// The one switch for the online rental agreement. Used by the homepage and /agreement.
// While `approved` is true, the homepage links to /agreement and signed agreements are sent.
// Set it to false to bring back the sign-up form and stop /agreement sending anything.
(function () {
  var settings = {
    legalName: 'Dominic Mifsud',      // person or company that holds the ABN
    bikeValue: '1,500', // dollars
    address: '2-18 Rosenthal Ave', // street address in Lane Cove
    permittedArea: 'Greater Sydney',  // e.g. 'Greater Sydney'
    maxLoadKg: '250',   // check against the bike's manual
    trackerDays: '30',    // days routine location data is kept
    privacyUrl: '',     // full address of the privacy policy; while empty, clause 17.7 leaves it out
    gpsTracker: 'Yes',  // 'No' removes the tracking consent
    bond: '0'
  };
  var approved = true;

  var complete = Object.keys(settings).every(function (key) { return key === 'privacyUrl' || settings[key] !== ''; });
  window.rentalAgreement = { settings: settings, live: approved && complete };
})();
