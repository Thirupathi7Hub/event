import nodemailer from 'nodemailer';

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Email templates
const emailTemplates = {
  bookingConfirmation: (booking) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #D4AF37, #F4D03F); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .booking-details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>💎 Élégant Events</h1>
          <p>Booking Confirmation</p>
        </div>
        <div class="content">
          <h2>Thank You, ${booking.clientName}!</h2>
          <p>We've received your booking request and are excited to help you create an unforgettable event.</p>
          
          <div class="booking-details">
            <h3>Booking Details:</h3>
            <p><strong>Event Type:</strong> ${booking.eventType}</p>
            <p><strong>Event Date:</strong> ${booking.formattedEventDate}</p>
            <p><strong>Guest Count:</strong> ${booking.guestCount || 'To be confirmed'}</p>
            <p><strong>Status:</strong> <span style="color: #D4AF37;">${booking.status}</span></p>
            ${booking.selectedPackage ? `<p><strong>Selected Package:</strong> ${booking.selectedPackage.packageName}</p>` : ''}
          </div>
          
          <p><strong>What happens next?</strong></p>
          <ul>
            <li>Our event specialist will contact you within 24 hours</li>
            <li>We'll discuss your requirements in detail</li>
            <li>You'll receive a customized proposal</li>
            <li>We'll confirm all arrangements</li>
          </ul>
          
          <p>If you have any immediate questions, feel free to reply to this email or call us at +1 (555) 123-4567.</p>
          
          <p>Best regards,<br>The Élégant Events Team</p>
        </div>
        <div class="footer">
          <p>Élégant Events &copy; ${new Date().getFullYear()} | Creating Unforgettable Moments</p>
        </div>
      </div>
    </body>
    </html>
  `,
  
  adminNotification: (booking) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #dc3545; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 10px 10px; }
        .booking-details { background: white; padding: 15px; border-radius: 8px; margin: 15px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h2>📋 New Booking Request</h2>
        </div>
        <div class="content">
          <h3>New booking received from ${booking.clientName}</h3>
          
          <div class="booking-details">
            <p><strong>Client:</strong> ${booking.clientName}</p>
            <p><strong>Email:</strong> ${booking.clientEmail}</p>
            <p><strong>Phone:</strong> ${booking.clientPhone}</p>
            <p><strong>Event Type:</strong> ${booking.eventType}</p>
            <p><strong>Event Date:</strong> ${booking.formattedEventDate}</p>
            <p><strong>Guests:</strong> ${booking.guestCount || 'Not specified'}</p>
            ${booking.selectedPackage ? `<p><strong>Package:</strong> ${booking.selectedPackage.packageName}</p>` : ''}
            ${booking.customRequirements ? `<p><strong>Requirements:</strong> ${booking.customRequirements}</p>` : ''}
          </div>
          
          <p><a href="${process.env.CLIENT_URL}/admin/bookings/${booking._id}">View in Admin Panel</a></p>
        </div>
      </div>
    </body>
    </html>
  `
};

// Send booking confirmation to client
export const sendBookingConfirmation = async (booking) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: booking.clientEmail,
      subject: `Booking Confirmation - Élégant Events`,
      html: emailTemplates.bookingConfirmation(booking)
    };
    
    await transporter.sendMail(mailOptions);
    console.log(`✅ Booking confirmation email sent to ${booking.clientEmail}`);
    
    // Also send notification to admin
    await sendAdminNotification(booking);
    
  } catch (error) {
    console.error('❌ Failed to send booking confirmation email:', error);
    throw error;
  }
};

// Send notification to admin
export const sendAdminNotification = async (booking) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: process.env.ADMIN_EMAIL || process.env.EMAIL_USER,
      subject: `New Booking: ${booking.clientName} - ${booking.eventType}`,
      html: emailTemplates.adminNotification(booking)
    };
    
    await transporter.sendMail(mailOptions);
    console.log(`✅ Admin notification sent for booking ${booking._id}`);
    
  } catch (error) {
    console.error('❌ Failed to send admin notification:', error);
    // Don't throw error for admin notifications to avoid failing the booking
  }
};

// Send general contact form email
export const sendContactFormEmail = async (contactData) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: process.env.ADMIN_EMAIL || process.env.EMAIL_USER,
      subject: `New Contact Form: ${contactData.name}`,
      html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${contactData.name}</p>
        <p><strong>Email:</strong> ${contactData.email}</p>
        <p><strong>Phone:</strong> ${contactData.phone || 'Not provided'}</p>
        <p><strong>Subject:</strong> ${contactData.subject || 'General Inquiry'}</p>
        <p><strong>Message:</strong></p>
        <p>${contactData.message}</p>
      `
    };
    
    await transporter.sendMail(mailOptions);
    console.log(`✅ Contact form email sent for ${contactData.name}`);
    
  } catch (error) {
    console.error('❌ Failed to send contact form email:', error);
    throw error;
  }
};

export default {
  sendBookingConfirmation,
  sendAdminNotification,
  sendContactFormEmail
};