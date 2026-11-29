// Google Analytics 4 for thedependablehandyman.com
//
// The Google tag (gtag.js) loads in each page's <head> with the Google Ads ID.
// This file adds the GA4 property to it and records clicks on the ways a
// customer can reach us, so GA4 can show which pages and traffic sources
// turn into bookings, calls and texts.
//
// Events sent (mark book_online_click as a key event in GA4):
//   book_online_click  link to the Jobber online booking page
//   estimate_click     link to the Free Virtual Estimates page
//   phone_click        tel: link
//   text_click         sms: link
// Each event has link_text and link_location (mobile_bar, header, footer or page).
//
// Jobber sends its own "purchase" event to GA4 when a booking is finished,
// once the same GA4 ID is added to the forms in Jobber's settings.
//
// Lead source for Jobber: Jobber saves utm_source as the client's lead source
// (and the other UTM tags in its lead source report) when they are on the
// booking or request link. This file remembers where the visitor came from
// for the whole visit and adds it to every Jobber link and to the embedded
// request form. See sourceFromLanding() for the rules.
(function () {
  var GA4_ID = 'G-1PF61FG2XQ';
  var SOURCE_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term',
    'utm_content', 'gclid', 'msclkid', 'fbclid'];
  var STORE = 'tdh_source';

  // Where this visit came from, worked out on the page the visitor landed on:
  // 1. UTM tags or ad click IDs in the address (gclid = Google Ads,
  //    msclkid = Microsoft Ads, fbclid = Facebook)
  // 2. Otherwise the site they came from (Google or Bing search = organic)
  // Returns null when there is nothing new (an internal page, or a direct visit).
  function sourceFromLanding() {
    var found = {};
    var params = new URLSearchParams(window.location.search);
    SOURCE_KEYS.forEach(function (k) {
      var v = params.get(k);
      if (v) found[k] = v.slice(0, 100);
    });
    if (!found.utm_source) {
      if (found.gclid) { found.utm_source = 'google'; found.utm_medium = found.utm_medium || 'cpc'; }
      else if (found.msclkid) { found.utm_source = 'bing'; found.utm_medium = found.utm_medium || 'cpc'; }
      else if (found.fbclid) { found.utm_source = 'facebook'; found.utm_medium = found.utm_medium || 'social'; }
    }
    if (found.utm_source) return found;

    var ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    if (!ref || ref === window.location.hostname) return null;
    if (/(^|\.)google\./.test(ref)) return { utm_source: 'google', utm_medium: 'organic' };
    if (/(^|\.)bing\.com$/.test(ref)) return { utm_source: 'bing', utm_medium: 'organic' };
    return { utm_source: ref.replace(/^www\./, ''), utm_medium: 'referral' };
  }

  var source = null;
  try {
    source = sourceFromLanding();
    if (source) sessionStorage.setItem(STORE, JSON.stringify(source));
    else source = JSON.parse(sessionStorage.getItem(STORE) || 'null');
  } catch (e) {}
  if (!source) source = { utm_source: 'website' };

  // Adds the visit's source to a Jobber link, keeping any tags it already has.
  window.tdhAddSource = function (url) {
    try {
      var u = new URL(url, window.location.href);
      Object.keys(source).forEach(function (k) {
        if (!u.searchParams.has(k)) u.searchParams.set(k, source[k]);
      });
      return u.toString();
    } catch (e) {
      return url;
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    var links = document.querySelectorAll('a[href*="clienthub.getjobber.com"]');
    for (var i = 0; i < links.length; i++) {
      links[i].setAttribute('href', window.tdhAddSource(links[i].getAttribute('href')));
    }
  });

  if (typeof window.gtag !== 'function') return;

  window.gtag('config', GA4_ID, {
    // Keep the same visitor when they move to Jobber's booking pages
    linker: { domains: ['clienthub.getjobber.com'] }
  });

  function where(link) {
    if (link.closest('.mobile-action-bar')) return 'mobile_bar';
    if (link.closest('header')) return 'header';
    if (link.closest('footer')) return 'footer';
    return 'page';
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('a[href]') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    var name = null;
    if (href.indexOf('clienthub.getjobber.com/booking') !== -1) name = 'book_online_click';
    else if (href.indexOf('free-virtual-estimates') !== -1) name = 'estimate_click';
    else if (href.indexOf('tel:') === 0) name = 'phone_click';
    else if (href.indexOf('sms:') === 0) name = 'text_click';
    if (!name) return;
    window.gtag('event', name, {
      link_text: (link.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 100),
      link_location: where(link)
    });
  });
})();
