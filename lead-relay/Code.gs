/**
 * JM Realtor lead relay — Google Apps Script
 *
 * Receives a form payload from jm-realtor.com and sends Jesús a WhatsApp
 * message through CallMeBot. Optionally also emails jesus@jm-realtor.com
 * (off by default, because EmailJS on the site already does that).
 *
 * Setup: see README.md in this folder. Paste your CallMeBot API key below,
 * then deploy as a Web App (Execute as: Me, Who has access: Anyone).
 * Never commit a real API key to the GitHub repo.
 */

var TO_EMAIL = "jesus@jm-realtor.com";
var TO_PHONE = "971526259218";
var CALLMEBOT_APIKEY = "PASTE_CALLMEBOT_APIKEY_HERE";

// EmailJS already emails this address from the website. Set true if you
// want a backup copy from this script as well (you may then get two emails).
var SEND_EMAIL = false;

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    var data = raw ? JSON.parse(raw) : {};
    var text = formatMessage(data);
    sendWhatsApp(text);
    if (SEND_EMAIL) {
      MailApp.sendEmail({
        to: TO_EMAIL,
        subject: data.type === "seminar" ? "New seminar registration — jm-realtor.com" : "New lead — jm-realtor.com",
        body: text
      });
    }
    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput("JM Realtor lead relay is running.");
}

function sendWhatsApp(text) {
  var key = String(CALLMEBOT_APIKEY || "").trim();
  if (!key || key.indexOf("PASTE_") === 0) {
    throw new Error("CallMeBot API key is not set");
  }
  var phone = "+" + String(TO_PHONE || "").replace(/^\+/, "").replace(/\s+/g, "");
  var url = "https://api.callmebot.com/whatsapp.php"
    + "?phone=" + encodeURIComponent(phone)
    + "&text=" + encodeURIComponent(text)
    + "&apikey=" + encodeURIComponent(key);
  var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
  if (res.getResponseCode() >= 400) {
    throw new Error("CallMeBot HTTP " + res.getResponseCode() + " " + res.getContentText());
  }
}

function formatMessage(data) {
  data = data || {};
  var lines;
  if (data.type === "seminar") {
    lines = [
      "New seminar registration — jm-realtor.com",
      "Name: " + (data.from_name || data.name || ""),
      "Phone: " + (data.phone || ""),
      "Email: " + (data.from_email || data.email || ""),
      "Venue: " + (data.venue || ""),
      "Income: " + (data.income || ""),
      "Seminar: " + (data.project || ""),
      "Page: " + (data.page || "")
    ];
  } else {
    lines = [
      "New lead — jm-realtor.com",
      "Name: " + (data.from_name || data.name || ""),
      "Phone: " + (data.phone || ""),
      "Email: " + (data.from_email || data.email || ""),
      "Budget: " + (data.budget || ""),
      "Area: " + (data.area || ""),
      "Project: " + (data.project || ""),
      "Page: " + (data.page || "")
    ];
  }
  return lines.join("\n");
}
