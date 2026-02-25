using System;
using System.Net;
using System.Net.Mail;
using System.Threading.Tasks;

class Program
{
    static async Task Main()
    {
        var smtpHost = "smtp.gmail.com";
        var smtpPort = 587;
        var smtpUser = "kajan29062002@gmail.com";
        var smtpPass = "yabxolmgfkjxuwqy";
        var fromEmail = "kajan29062002@gmail.com";
        var fromName = "UniVerse System";
        var toEmail = "kajan29062002@gmail.com";

        Console.WriteLine("Connecting to SMTP server...");

        using var client = new SmtpClient(smtpHost, smtpPort)
        {
            Credentials = new NetworkCredential(smtpUser, smtpPass),
            EnableSsl = true
        };

        var message = new MailMessage
        {
            From = new MailAddress(fromEmail, fromName),
            Subject = "UniVerse SMTP Test - Sample Email",
            Body = @"<div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>
                <h2 style='color:#4a90d9;'>UniVerse - SMTP Test Email</h2>
                <p>Hello!</p>
                <p>This is a <strong>sample test email</strong> sent from the UniVerse system to verify that SMTP is working correctly.</p>
                <p style='color:#27ae60;font-weight:bold;'>SMTP is configured and working!</p>
                <hr style='border:none;border-top:1px solid #eee;margin:20px 0;'/>
                <p style='color:#888;font-size:12px;'>Sent at: " + DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss UTC") + @"</p>
            </div>",
            IsBodyHtml = true
        };
        message.To.Add(toEmail);

        try
        {
            await client.SendMailAsync(message);
            Console.WriteLine("SUCCESS: Email sent to " + toEmail);
        }
        catch (Exception ex)
        {
            Console.WriteLine("FAILED: " + ex.Message);
            if (ex.InnerException != null)
                Console.WriteLine("Inner: " + ex.InnerException.Message);
        }
    }
}
