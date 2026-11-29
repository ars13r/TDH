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
(function () {
  var GA4_ID = 'G-1PF61FG2XQ';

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
