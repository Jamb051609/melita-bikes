// The one switch for the online rental agreement. Used by the homepage and /agreement.
// Fill in every value, then set `approved` to true once a lawyer has reviewed the terms.
// Until both are done, the homepage keeps the sign-up form and /agreement sends nothing.
(function () {
  var settings = {
    legalName: 'Dominic Mifsud',      // person or company that holds the ABN
    bikeValue: '1,500', // dollars
    theftCap: '',       // dollars
    address: '2-18 Rosenthal Ave', // street address in Lane Cove
    permittedArea: 'Greater Sydney',  // e.g. 'Greater Sydney'
    maxLoadKg: '250',   // check against the bike's manual
    trackerDays: '30',    // days routine location data is kept
    privacyUrl: '',     // full address of the privacy policy
    gpsTracker: 'Yes',  // 'No' removes the tracking consent
    bond: '0'
  };
  var approved = false;

  var complete = Object.keys(settings).every(function (key) { return settings[key] !== ''; });
  window.rentalAgreement = { settings: settings, live: approved && complete };
})();
