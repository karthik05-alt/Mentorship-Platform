/**
 * Google Meet URL Validator and Normalizer
 * Enforces strict validation rules:
 * - Must use HTTPS scheme
 * - Domain must strictly be meet.google.com
 * - Must contain a valid meeting code format (e.g. abc-defg-hij or valid path)
 * - Rejects any dangerous schemes (javascript:, data:, etc.) or unrelated domains
 */

function validateGoogleMeetUrl(urlStr) {
  if (!urlStr || typeof urlStr !== 'string') {
    return {
      isValid: false,
      error: 'Google Meet URL is required.'
    };
  }

  const trimmed = urlStr.trim();

  // Basic sanity check against dangerous patterns
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return {
      isValid: false,
      error: 'Invalid or unsafe URL scheme.'
    };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch (err) {
    return {
      isValid: false,
      error: 'Malformed URL. Please enter a valid URL including https://'
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      isValid: false,
      error: 'Google Meet link must use secure https:// protocol.'
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (hostname !== 'meet.google.com') {
    return {
      isValid: false,
      error: 'Meeting link domain must strictly be meet.google.com (e.g. https://meet.google.com/abc-defg-hij).'
    };
  }

  // Google Meet paths are typically /abc-defg-hij or /lookup/...
  const pathname = parsed.pathname.replace(/^\/+|\/+$/g, '');
  if (!pathname) {
    return {
      isValid: false,
      error: 'Meeting code is missing. Please provide the full Google Meet meeting link.'
    };
  }

  // Google Meet standard meeting code pattern is 3 letters, 4 letters, 3 letters (e.g. abc-defg-hij)
  // or lookup/dial-in room tokens.
  const meetCodeRegex = /^([a-z]{3}-[a-z]{4}-[a-z]{3}|[a-zA-Z0-9_-]{5,30}|lookup\/[a-zA-Z0-9_-]+)$/i;
  if (!meetCodeRegex.test(pathname)) {
    return {
      isValid: false,
      error: 'Invalid Google Meet meeting code format. Expected format like https://meet.google.com/abc-defg-hij.'
    };
  }

  // Normalize: keep protocol, hostname, and path cleanly
  const normalizedUrl = `https://meet.google.com/${pathname.toLowerCase()}`;

  return {
    isValid: true,
    normalizedUrl,
    meetingCode: pathname.toLowerCase()
  };
}

module.exports = {
  validateGoogleMeetUrl
};
