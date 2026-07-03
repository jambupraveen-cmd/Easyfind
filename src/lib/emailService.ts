// Mock Email Notification Service
export interface MockEmailLog {
  id: string;
  recipientEmail: string;
  subject: string;
  body: string;
  sentAt: string;
  type: 'order_status' | 'promotion';
}

/**
 * Sends a mock email notification, saves it in the local store,
 * and dispatches a custom window event for real-time UI updates.
 */
export const sendMockEmail = (
  recipientEmail: string,
  subject: string,
  body: string,
  type: 'order_status' | 'promotion'
): MockEmailLog => {
  const log: MockEmailLog = {
    id: 'EML-' + Math.floor(100000 + Math.random() * 900000),
    recipientEmail: recipientEmail.toLowerCase().trim(),
    subject,
    body,
    sentAt: new Date().toISOString(),
    type
  };

  const logs = getMockEmailLogs();
  logs.unshift(log);
  
  // Keep the last 100 email logs to prevent excessive storage usage
  if (logs.length > 100) {
    logs.pop();
  }

  try {
    localStorage.setItem('luxecart_mock_emails', JSON.stringify(logs));
  } catch (e) {
    console.error('Failed to write email logs to local storage', e);
  }

  // Dispatch custom event for real-time app reaction
  const event = new CustomEvent('luxecart_new_email', { detail: log });
  window.dispatchEvent(event);

  console.log(`📬 [Mock Email Service] Sent ${type.toUpperCase()} email to ${recipientEmail}`);
  return log;
};

/**
 * Retrieves all mock email logs from local storage.
 */
export const getMockEmailLogs = (): MockEmailLog[] => {
  try {
    const data = localStorage.getItem('luxecart_mock_emails');
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

/**
 * Retrieves mock email logs for a specific recipient.
 */
export const getMockEmailsForRecipient = (email: string): MockEmailLog[] => {
  const cleanEmail = email.toLowerCase().trim();
  return getMockEmailLogs().filter(log => log.recipientEmail === cleanEmail);
};

/**
 * Clears all email logs from local storage.
 */
export const clearMockEmailLogs = () => {
  try {
    localStorage.removeItem('luxecart_mock_emails');
  } catch (e) {
    console.error('Failed to clear email logs', e);
  }
};
