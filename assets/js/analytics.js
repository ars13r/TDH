// Google Analytics 4 for thedependablehandyman.com
//
// The Google tag (gtag.js) loads in each page's <head> with the Google Ads ID.
// This file adds the GA4 property to it and records clicks on the ways a
// customer can reach us, so GA4 can show which pages and traffic sources
// turn into bookings, calls and texts.
//
// Events sent (online booking was removed Nov 2026):
//   estimate_click     link to the Free Virtual Estimates page or its form
//   phone_click        tel: link
//   text_click         sms: link
// Each event has link_text and link_location (mobile_bar, header, footer or page).
//
// Jobber sends its own "generate_lead" event to GA4 when a request is sent,
// once the same GA4 ID is added to the forms in Jobber's settings.
//
// Lead source for Jobber: this file remembers where the visitor came from for
// the whole visit and adds it to the Jobber request form, so the lead source in
// Jobber reads "Google Ads", "Google Organic", "Bing" and so on. See JOBBER_KEYS and
// sourceFromLanding() for the rules.
(function () {
  var GA4_ID = 'G-1PF61FG2XQ';
  var CLICK_IDS = ['gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid'];
  var SOURCE_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term',
    'utm_content'].concat(CLICK_IDS);
  // What Jobber gets. Not utm_campaign: Jobber uses it as the client's lead
  // source instead of utm_source (tested Nov 29, 2026), so Google Ads leads were
  // named after the campaign number. GA4 still gets every tag.
  var JOBBER_KEYS = ['utm_source', 'utm_medium'].concat(CLICK_IDS);
  var STORE = 'tdh_source_v2';

  // Local previews and test copies must not send data to the live property.
  if (!/^(www\.)?thedependablehandyman\.com$/.test(window.location.hostname)) {
    window['ga-disable-' + GA4_ID] = true;
  }

  // Set when the source came only from an ad click ID GA4 does not label itself,
  // so GA4 and Jobber record the same thing.
  var gaCampaign = null;

  // Where this visit came from, worked out on the page the visitor landed on.
  // GA4 also reads UTM tags on Jobber's pages, so these must match what GA4
  // would record. Never invent a source for a direct visit, and never tag our
  // own site or Jobber as the source.
  function sourceFromLanding() {
    var found = {};
    var params = new URLSearchParams(window.location.search);
    SOURCE_KEYS.forEach(function (k) {
      var v = params.get(k);
      if (v) found[k] = CLICK_IDS.indexOf(k) === -1 ? v.slice(0, 100) : v;
    });
    if (found.utm_source) return found;
    if (found.gclid || found.gbraid || found.wbraid) {
      found.utm_source = 'google';
      found.utm_medium = found.utm_medium || 'cpc';
      return found;
    }
    if (found.msclkid || found.fbclid) {
      found.utm_source = found.msclkid ? 'bing' : 'facebook';
      found.utm_medium = found.utm_medium || (found.msclkid ? 'cpc' : 'social');
      gaCampaign = { campaign_source: found.utm_source, campaign_medium: found.utm_medium };
      if (found.utm_campaign) gaCampaign.campaign_name = found.utm_campaign;
      return found;
    }

    var ref;
    try { ref = new URL(document.referrer); } catch (e) { return null; }
    if (!/^https?:$/.test(ref.protocol)) return null;
    var host = ref.hostname.replace(/^www\./, '');
    if (host === window.location.hostname.replace(/^www\./, '')) return null;
    if (/(^|\.)getjobber\.com$/.test(host)) return null;
    if (/^google\.[a-z.]+$/.test(host)) return { utm_source: 'google', utm_medium: 'organic' };
    if (/^bing\.com$/.test(host)) return { utm_source: 'bing', utm_medium: 'organic' };
    if (/^duckduckgo\.com$/.test(host)) return { utm_source: 'duckduckgo', utm_medium: 'organic' };
    if (/(^|\.)search\.yahoo\.com$/.test(host)) return { utm_source: 'yahoo', utm_medium: 'organic' };
    return { utm_source: host, utm_medium: 'referral' };
  }

  var source = null;
  try { source = sourceFromLanding(); } catch (e) {}
  try {
    if (source) sessionStorage.setItem(STORE, JSON.stringify(source));
    else source = JSON.parse(sessionStorage.getItem(STORE) || 'null');
  } catch (e) {}
  source = source || {};

  // Names for Google visits in Jobber: google_ads for ads, google_organic for free
  // results. The TDH dashboard counts "Google Ads" (and older "Google") as paid
  // Search. Only Jobber sees these names; GA4 keeps google / cpc and google / organic.
  function jobberSource() {
    if (!/^google$/i.test(source.utm_source)) return source.utm_source;
    var paid = source.gclid || source.gbraid || source.wbraid ||
      /^(cpc|ppc|paid.*)$/i.test(source.utm_medium || '');
    return paid ? 'google_ads' : 'google_organic';
  }

  // Adds the visit's source to a Jobber link, keeping any tags it already has.
  window.tdhAddSource = function (url) {
    try {
      var u = new URL(url, window.location.href);
      JOBBER_KEYS.forEach(function (k) {
        if (source[k] && !u.searchParams.has(k)) u.searchParams.set(k, k === 'utm_source' ? jobberSource() : source[k]);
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

  // Keep the same visitor when they move to Jobber's booking pages
  var config = { linker: { domains: ['clienthub.getjobber.com'] } };
  for (var key in gaCampaign) config[key] = gaCampaign[key];
  window.gtag('config', GA4_ID, config);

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
    if (href.indexOf('free-virtual-estimates') !== -1 || href === '#estimate-form') name = 'estimate_click';
    else if (href.indexOf('tel:') === 0) name = 'phone_click';
    else if (href.indexOf('sms:') === 0) name = 'text_click';
    if (!name) return;
    window.gtag('event', name, {
      link_text: (link.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 100),
      link_location: where(link)
    });
  });
})();
