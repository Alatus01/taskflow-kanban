const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
const { google } = require('googleapis');
const OAuth2 = google.auth.OAuth2;

dotenv.config();

// email configuration
const createTransporter = async () => {
    try {
        if (process.env.NODE_ENV === 'production') {
            // gmail OAuth2 setup
            const oauth2Client = new OAuth2(
                process.env.GMAIL_CLIENT_ID,
                process.env.GMAIL_CLIENT_SECRET,
                'https://developers.google.com/oauthplayground'
            );

            oauth2Client.setCredentials({
                refresh_token: process.env.GMAIL_REFRESH_TOKEN,
            });

            const accessToken = await new Promise((resolve, reject) => {
                oauth2Client.getAccessToken((err, token) => {
                    if (err) reject(err);
                    resolve(token);
                });
            });

            return nodemailer.createTransport({
                service: 'gmail',
                auth: {
                    type: 'OAuth2',
                    user: process.env.EMAIL_USERNAME,
                    accessToken,
                    clientId: process.env.OAUTH_CLIENT_ID,
                    clientSecret: process.env.OAUTH_CLIENT_SECRET,
                    refreshToken: process.env.OAUTH_REFRESH_TOKEN
                }
            });
        } else {
            // mailtrap for development
            return nodemailer.createTransport({
                host: process.env.EMAIL_HOST,
                port: process.env.EMAIL_PORT,
                auth: {
                    user: process.env.EMAIL_USERNAME,
                    pass: process.env.EMAIL_PASSWORD
                }
            });
        }
    } catch (error) {
        console.error('Error creating transporter:', error);
        throw err;
    }
};

// send email function
const sendEmail = async (emailOptions) => {
    try {
        const transporter = await createTransporter();

        const mailOptions = {
            from: `"TaskFlow" <${process.env.EMAIL_FROM}>`,
            ...emailOptions
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent: %s', info.messageId);
        return info;
    } catch (error) {
        console.error('Error sending email:', error);
        throw error;
    }
};

// specific email functions
module.exports = {
    sendWelcomeEmail: async (user) => {
        await sendEmail({
            to: user.email,
            subject: 'Welcome to TaskFlow',
            html: `
            <h1>Welcome ${user.name}!</h1>
            <p>Your account has been successfully created.</p>
            <p>Start organizing your tasks today!</p>
            `
        });
    },

    sendPasswordResetEmail: async (user, resetUrl) => {
        await sendEmail({
            to: user.email,
            subject: 'Password Reset Request',
            html: `
            <h1>Password Reset</h1>
            <p>Hi ${user.name},</p>
            <p>We received a request to reset your password. Click the link below to reset it:</p>
            <a href="${resetUrl}">Reset Password</a>
            <p>This link will expire in 30 minutes.</p>
            <p>If you did not request this, please ignore this email.</p>
            `
        });
    },

    sendNotificationEmail: async (user, message) => {
        await sendEmail({
            to: user.email,
            subject: 'New Notification',
            html: `
            <h1>Notification</h1>
            <p>${message}</p>
            `
        });
    }
};