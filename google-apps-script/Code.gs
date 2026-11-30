/**
 * Cal Equestrian Lesson Scheduler - Google Sheets Backend
 * 
 * Instructions:
 * 1. Open Google Sheets and create a new sheet (e.g. "Cal Equestrian Lesson Scheduler").
 * 2. In the menu, click Extensions > Apps Script.
 * 3. Delete any code in the editor, paste this entire file, and click Save (disk icon).
 * 4. Click "Deploy" (top right) > "New deployment".
 * 5. Click the gear icon next to "Select type" and choose "Web app".
 * 6. Set Description: "Scheduler Backend".
 * 7. Set "Execute as": "Me" (your Google account).
 * 8. Set "Who has access": "Anyone" (crucial: allows the website to submit availability).
 * 9. Click "Deploy". Authorize permissions if prompted.
 * 10. Copy the "Web app URL" (ends in /exec) and save it in the app settings or GitHub repo variable VITE_GOOGLE_SCRIPT_URL.
 */

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Roster tab
  var rosterSheet = ss.getSheetByName('Roster');
  if (!rosterSheet) {
    rosterSheet = ss.insertSheet('Roster');
    rosterSheet.appendRow(['id', 'name', 'email', 'is_driver', 'slots', 'updated_at']);
    rosterSheet.getRange(1, 1, 1, 6).setFontWeight('bold');
  }

  // 2. Coach tab
  var coachSheet = ss.getSheetByName('Coach');
  if (!coachSheet) {
    coachSheet = ss.insertSheet('Coach');
    coachSheet.appendRow(['id', 'slots', 'updated_at', 'updated_by']);
    coachSheet.getRange(1, 1, 1, 4).setFontWeight('bold');
    coachSheet.appendRow([1, '[]', new Date().toISOString(), 'admin']);
  }

  // 3. Pairings tab
  var pairingsSheet = ss.getSheetByName('Pairings');
  if (!pairingsSheet) {
    pairingsSheet = ss.insertSheet('Pairings');
    pairingsSheet.appendRow(['id', 'created_at', 'created_by', 'label', 'is_selected', 'data']);
    pairingsSheet.getRange(1, 1, 1, 6).setFontWeight('bold');
  }

  // Delete default "Sheet1" if empty
  var sheet1 = ss.getSheetByName('Sheet1');
  if (sheet1 && ss.getSheets().length > 1) {
    try { ss.deleteSheet(sheet1); } catch (e) {}
  }
}

function doGet(e) {
  setupSheets();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var action = (e && e.parameter && e.parameter.action) || 'all';

  var result = { ok: true };

  try {
    if (action === 'all' || action === 'roster') {
      result.roster = getRosterData(ss);
    }
    if (action === 'all' || action === 'coach') {
      result.coach = getCoachData(ss);
    }
    if (action === 'all' || action === 'pairings') {
      result.pairings = getPairingsData(ss);
    }
  } catch (err) {
    result = { ok: false, error: err.toString() };
  }

  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  setupSheets();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var response = { ok: true };

  try {
    var body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
    var action = body.action || '';

    if (action === 'saveAvailability') {
      saveAvailability(ss, body);
    } else if (action === 'saveCoach') {
      saveCoach(ss, body);
    } else if (action === 'toggleDriver') {
      toggleDriver(ss, body);
    } else if (action === 'deleteMember') {
      deleteMember(ss, body);
    } else if (action === 'savePairing') {
      savePairing(ss, body);
    } else if (action === 'selectPairing') {
      selectPairing(ss, body);
    } else if (action === 'deletePairing') {
      deletePairing(ss, body);
    } else if (action === 'resetSemester') {
      resetSemester(ss);
    } else {
      throw new Error('Unknown action: ' + action);
    }
  } catch (err) {
    response = { ok: false, error: err.toString() };
  }

  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

// ---------------- Helper Functions ----------------

function getRosterData(ss) {
  var sheet = ss.getSheetByName('Roster');
  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];

  var rows = [];
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0] && !row[2]) continue; // skip empty rows
    var slots = [];
    try {
      slots = typeof row[4] === 'string' ? JSON.parse(row[4] || '[]') : (row[4] || []);
    } catch (e) {
      slots = [];
    }
    rows.push({
      id: String(row[0] || row[2]),
      name: String(row[1] || ''),
      email: String(row[2] || '').trim().toLowerCase(),
      is_driver: String(row[3]).toLowerCase() === 'true' || row[3] === true,
      slots: slots,
      updated_at: row[5] ? new Date(row[5]).toISOString() : null,
      availability_updated_at: row[5] ? new Date(row[5]).toISOString() : null
    });
  }
  return rows;
}

function getCoachData(ss) {
  var sheet = ss.getSheetByName('Coach');
  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) {
    return { slots: [], updated_at: new Date().toISOString(), updated_by: null };
  }
  var row = data[1];
  var slots = [];
  try {
    slots = typeof row[1] === 'string' ? JSON.parse(row[1] || '[]') : (row[1] || []);
  } catch (e) {
    slots = [];
  }
  return {
    slots: slots,
    updated_at: row[2] ? new Date(row[2]).toISOString() : '',
    updated_by: row[3] ? String(row[3]) : null
  };
}

function getPairingsData(ss) {
  var sheet = ss.getSheetByName('Pairings');
  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];

  var rows = [];
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0]) continue;
    var parsedData = {};
    try {
      parsedData = typeof row[5] === 'string' ? JSON.parse(row[5]) : (row[5] || {});
    } catch (e) {
      parsedData = {};
    }
    rows.push({
      id: Number(row[0]),
      created_at: row[1] ? new Date(row[1]).toISOString() : new Date().toISOString(),
      created_by: row[2] ? String(row[2]) : null,
      label: row[3] ? String(row[3]) : null,
      is_selected: String(row[4]).toLowerCase() === 'true' || row[4] === true,
      data: parsedData
    });
  }
  // Sort descending by created_at
  rows.sort(function(a, b) {
    return new Date(b.created_at) - new Date(a.created_at);
  });
  return rows;
}

function saveAvailability(ss, body) {
  var sheet = ss.getSheetByName('Roster');
  var email = String(body.email || '').trim().toLowerCase();
  var name = String(body.name || '').trim();
  var isDriver = Boolean(body.is_driver);
  var slots = JSON.stringify(body.slots || []);
  var now = new Date().toISOString();

  if (!email) throw new Error('Email is required');

  var data = sheet.getDataRange().getValues();
  var foundRow = -1;
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][2]).trim().toLowerCase() === email) {
      foundRow = i + 1;
      break;
    }
  }

  if (foundRow > 0) {
    // Update existing row
    var existingName = sheet.getRange(foundRow, 2).getValue();
    sheet.getRange(foundRow, 2).setValue(name || existingName);
    if (body.is_driver !== undefined) {
      sheet.getRange(foundRow, 4).setValue(isDriver);
    }
    sheet.getRange(foundRow, 5).setValue(slots);
    sheet.getRange(foundRow, 6).setValue(now);
  } else {
    // Append new row
    var id = 'm_' + new Date().getTime();
    sheet.appendRow([id, name, email, isDriver, slots, now]);
  }
}

function saveCoach(ss, body) {
  var sheet = ss.getSheetByName('Coach');
  var slots = JSON.stringify(body.slots || []);
  var updatedBy = String(body.updated_by || 'admin');
  var now = new Date().toISOString();

  if (sheet.getLastRow() < 2) {
    sheet.appendRow([1, slots, now, updatedBy]);
  } else {
    sheet.getRange(2, 2, 1, 3).setValues([[slots, now, updatedBy]]);
  }
}

function toggleDriver(ss, body) {
  var sheet = ss.getSheetByName('Roster');
  var email = String(body.email || '').trim().toLowerCase();
  var isDriver = Boolean(body.is_driver);

  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][2]).trim().toLowerCase() === email || String(data[i][0]) === String(body.id)) {
      sheet.getRange(i + 1, 4).setValue(isDriver);
      return;
    }
  }
  throw new Error('Member not found: ' + email);
}

function deleteMember(ss, body) {
  var sheet = ss.getSheetByName('Roster');
  var email = String(body.email || '').trim().toLowerCase();
  var id = String(body.id || '');

  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if ((email && String(data[i][2]).trim().toLowerCase() === email) || (id && String(data[i][0]) === id)) {
      sheet.deleteRow(i + 1);
      return;
    }
  }
}

function savePairing(ss, body) {
  var sheet = ss.getSheetByName('Pairings');
  var id = new Date().getTime();
  var now = new Date().toISOString();
  var label = String(body.label || 'Saved Pairing');
  var createdBy = String(body.email || 'admin');
  var isSelected = Boolean(body.select);
  var dataStr = JSON.stringify(body.data || {});

  if (isSelected) {
    // Deselect other pairings
    var lastRow = sheet.getLastRow();
    if (lastRow >= 2) {
      for (var i = 2; i <= lastRow; i++) {
        sheet.getRange(i, 5).setValue(false);
      }
    }
  }

  sheet.appendRow([id, now, createdBy, label, isSelected, dataStr]);
}

function selectPairing(ss, body) {
  var sheet = ss.getSheetByName('Pairings');
  var id = Number(body.id);
  var data = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    var match = Number(data[i][0]) === id;
    sheet.getRange(i + 1, 5).setValue(match);
  }
}

function deletePairing(ss, body) {
  var sheet = ss.getSheetByName('Pairings');
  var id = Number(body.id);
  var data = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (Number(data[i][0]) === id) {
      sheet.deleteRow(i + 1);
      return;
    }
  }
}

function resetSemester(ss) {
  // Clear slots in Roster
  var rosterSheet = ss.getSheetByName('Roster');
  var lastRow = rosterSheet.getLastRow();
  if (lastRow >= 2) {
    for (var i = 2; i <= lastRow; i++) {
      rosterSheet.getRange(i, 5).setValue('[]');
      rosterSheet.getRange(i, 6).setValue(null);
    }
  }

  // Clear slots in Coach
  var coachSheet = ss.getSheetByName('Coach');
  if (coachSheet.getLastRow() >= 2) {
    coachSheet.getRange(2, 2).setValue('[]');
    coachSheet.getRange(2, 3).setValue(new Date().toISOString());
  }

  // Deselect pairings
  var pairingsSheet = ss.getSheetByName('Pairings');
  var pLastRow = pairingsSheet.getLastRow();
  if (pLastRow >= 2) {
    for (var j = 2; j <= pLastRow; j++) {
      pairingsSheet.getRange(j, 5).setValue(false);
    }
  }
}
