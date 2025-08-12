const nodemailer = require('nodemailer');

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Send verification email
const sendVerificationEmail = async (email, token) => {
  try {
    const transporter = createTransporter();
    
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:8000'}/verify-email/${token}`;
    
    const mailOptions = {
      from: `"Taksi App" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Email Adresinizi Doğrulayın',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #007bff;">Taksi App - Email Doğrulama</h2>
          <p>Merhaba,</p>
          <p>Hesabınızı doğrulamak için aşağıdaki butona tıklayın:</p>
          <a href="${verificationUrl}" 
             style="display: inline-block; background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0;">
            Email Adresimi Doğrula
          </a>
          <p>Veya aşağıdaki linki tarayıcınıza kopyalayın:</p>
          <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
          <p>Bu link 24 saat geçerlidir.</p>
          <p>Eğer bu işlemi siz yapmadıysanız, bu emaili görmezden gelebilirsiniz.</p>
          <hr>
          <p style="color: #666; font-size: 12px;">
            Bu email Taksi App tarafından gönderilmiştir.
          </p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log('Verification email sent to:', email);
    
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

// Send password reset email
const sendPasswordResetEmail = async (email, token) => {
  try {
    const transporter = createTransporter();
    
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:8000'}/reset-password/${token}`;
    
    const mailOptions = {
      from: `"Taksi App" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Şifre Sıfırlama',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #dc3545;">Taksi App - Şifre Sıfırlama</h2>
          <p>Merhaba,</p>
          <p>Şifrenizi sıfırlamak için aşağıdaki butona tıklayın:</p>
          <a href="${resetUrl}" 
             style="display: inline-block; background-color: #dc3545; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0;">
            Şifremi Sıfırla
          </a>
          <p>Veya aşağıdaki linki tarayıcınıza kopyalayın:</p>
          <p style="word-break: break-all; color: #666;">${resetUrl}</p>
          <p>Bu link 10 dakika geçerlidir.</p>
          <p>Eğer şifre sıfırlama talebinde bulunmadıysanız, bu emaili görmezden gelebilirsiniz.</p>
          <hr>
          <p style="color: #666; font-size: 12px;">
            Bu email Taksi App tarafından gönderilmiştir.
          </p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log('Password reset email sent to:', email);
    
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

// Send trip confirmation email
const sendTripConfirmationEmail = async (email, tripData) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"Taksi App" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Yolculuk Talebiniz Alındı',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #28a745;">Taksi App - Yolculuk Onayı</h2>
          <p>Merhaba,</p>
          <p>Yolculuk talebiniz başarıyla alındı. İşte detaylar:</p>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h3>Yolculuk Bilgileri</h3>
            <p><strong>Araç Tipi:</strong> ${tripData.vehicleType}</p>
            <p><strong>Alış Adresi:</strong> ${tripData.pickup.address}</p>
            <p><strong>Varış Adresi:</strong> ${tripData.destination.address}</p>
            <p><strong>Yük Tipi:</strong> ${tripData.cargo}</p>
            <p><strong>Ağırlık:</strong> ${tripData.weight} kg</p>
            <p><strong>Mesafe:</strong> ${tripData.distance.toFixed(1)} km</p>
            <p><strong>Tahmini Süre:</strong> ${tripData.estimatedDuration} dakika</p>
            <p><strong>Toplam Ücret:</strong> ${tripData.pricing.totalPrice} TL</p>
          </div>
          
          <p>Sürücü bulunduğunda size bildirim gönderilecektir.</p>
          <p>Teşekkürler,<br>Taksi App</p>
          
          <hr>
          <p style="color: #666; font-size: 12px;">
            Bu email Taksi App tarafından gönderilmiştir.
          </p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log('Trip confirmation email sent to:', email);
    
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

// Send trip status update email
const sendTripStatusUpdateEmail = async (email, tripData, status) => {
  try {
    const transporter = createTransporter();
    
    const statusMessages = {
      'accepted': 'Sürücü yolculuğunuzu kabul etti',
      'arriving': 'Sürücü yola çıktı',
      'arrived': 'Sürücü varış noktasına ulaştı',
      'in_progress': 'Yolculuk başladı',
      'completed': 'Yolculuk tamamlandı'
    };
    
    const mailOptions = {
      from: `"Taksi App" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: `Yolculuk Durumu: ${statusMessages[status]}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #007bff;">Taksi App - Yolculuk Güncellemesi</h2>
          <p>Merhaba,</p>
          <p>${statusMessages[status]}.</p>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h3>Yolculuk Bilgileri</h3>
            <p><strong>Durum:</strong> ${statusMessages[status]}</p>
            <p><strong>Alış:</strong> ${tripData.pickup.address}</p>
            <p><strong>Varış:</strong> ${tripData.destination.address}</p>
            <p><strong>Araç:</strong> ${tripData.vehicleType}</p>
          </div>
          
          <p>Uygulamadan yolculuğunuzu takip edebilirsiniz.</p>
          <p>Teşekkürler,<br>Taksi App</p>
          
          <hr>
          <p style="color: #666; font-size: 12px;">
            Bu email Taksi App tarafından gönderilmiştir.
          </p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log('Trip status update email sent to:', email);
    
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendTripConfirmationEmail,
  sendTripStatusUpdateEmail
}; 