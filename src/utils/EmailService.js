// Email Service using EmailJS
// Sends emails via EmailJS (https://emailjs.com)

const EMAILJS_SERVICE_ID = 'service_1tlbjft';
const EMAILJS_TEMPLATE_ID = 'template_065u8z8';
const EMAILJS_PUBLIC_KEY = 'qcCd80E_W08rdWPi1';
const EMAILJS_API_URL = 'https://api.emailjs.com/api/v1.0/email/send';

// Send training notification emails to all players
export const sendTrainingNotification = async (playerEmails, day, time) => {
  try {
    if (!playerEmails || playerEmails.length === 0) {
      console.log('No player emails to send to');
      return true;
    }

    const subject = 'Soccer Practice Scheduled: ' + day + ' at ' + time;
    const htmlContent = `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #555555; border-bottom: 2px solid #555555; padding-bottom: 10px;">Practice Scheduled!</h2>
        <p style="color: #333; font-size: 16px;">Dear Team Member,</p>
        <p style="color: #333; font-size: 16px;">Your coach has scheduled a practice session. Here are the details:</p>
        <div style="background-color: #f0f0f0; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 10px 0; color: #333; font-size: 16px;"><strong>Day:</strong> ${day}</p>
          <p style="margin: 10px 0; color: #333; font-size: 16px;"><strong>Time:</strong> ${time}</p>
        </div>
        <p style="color: #333; font-size: 16px;">Please confirm your availability!</p>
        <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #ddd; padding-top: 15px;">
          This is an automated message from DavidIA - Soccer Team Manager.
        </p>
      </div>`;

    for (const email of playerEmails) {
      await sendEmail({ to: email, subject: subject, html: htmlContent });
    }

    console.log('Training emails sent to ' + playerEmails.length + ' players');
    return true;
  } catch (error) {
    console.error('Error sending training emails:', error.message);
    throw error;
  }
};

// Send reminder email for players to submit availability
export const sendReminderEmail = async (playerEmails, reminderText = null) => {
  try {
    if (!playerEmails || playerEmails.length === 0) {
      console.log('No player emails to send to');
      return true;
    }

    const defaultText = 'Your coach is waiting for your availability submission!';
    const message = reminderText || defaultText;

    const htmlContent = `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #555555;">Please Submit Your Availability</h2>
        <p style="color: #333; font-size: 16px;">Dear Team Member,</p>
        <p style="color: #333; font-size: 16px;">${message}</p>
        <p style="color: #333; font-size: 16px;">Please open the DavidIA app and submit your availability so your coach can schedule the best practice time!</p>
        <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #ddd; padding-top: 15px;">
          This is an automated message from DavidIA - Soccer Team Manager.
        </p>
      </div>`;

    for (const email of playerEmails) {
      await sendEmail({
        to: email,
        subject: 'Please Submit Your Weekly Availability',
        html: htmlContent,
      });
    }

    console.log('Reminder emails sent to ' + playerEmails.length + ' players');
    return true;
  } catch (error) {
    console.error('Error sending reminder emails:', error.message);
    throw error;
  }
};

// Send custom email
export const sendCustomEmail = async (playerEmails, subject, htmlContent) => {
  try {
    if (!playerEmails || playerEmails.length === 0) {
      console.log('No recipient emails provided');
      return true;
    }

    for (const email of playerEmails) {
      await sendEmail({ to: email, subject: subject, html: htmlContent });
    }

    console.log('Custom emails sent to ' + playerEmails.length + ' recipients');
    return true;
  } catch (error) {
    console.error('Error sending custom emails:', error.message);
    throw error;
  }
};

// Internal function to send email via EmailJS REST API
const sendEmail = async ({ to, subject, html }) => {
  try {
    console.log('Attempting to send email to:', to);
    const response = await fetch(EMAILJS_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'origin': 'http://localhost',
      },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        template_params: {
          to_email: to,
          subject: subject,
          message: html,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText);
    }

    console.log('Email sent to ' + to);
    return { success: true };
  } catch (error) {
    console.error('Error sending email to ' + to + ':', error.message || error);
    throw new Error(error.message || 'Unknown EmailJS error');
  }
};
