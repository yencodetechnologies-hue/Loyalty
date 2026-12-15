import { env } from "../config/env";

export interface SmsProvider {
  sendOtp(mobile: string, code: string): Promise<void>;
}

class ConsoleSmsProvider implements SmsProvider {
  async sendOtp(mobile: string, code: string): Promise<void> {
    console.log(`[sms:console] OTP for ${mobile}: ${code}`);
  }
}

class Msg91Provider implements SmsProvider {
  async sendOtp(mobile: string, code: string): Promise<void> {
    if (!env.msg91AuthKey || !env.msg91TemplateId) {
      throw new Error("MSG91 credentials are not configured");
    }
    const response = await fetch("https://control.msg91.com/api/v5/flow/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authkey: env.msg91AuthKey,
      },
      body: JSON.stringify({
        template_id: env.msg91TemplateId,
        sender: env.msg91SenderId,
        recipients: [{ mobiles: mobile.startsWith("91") ? mobile : `91${mobile}`, otp: code }],
      }),
    });
    if (!response.ok) {
      throw new Error(`MSG91 request failed with status ${response.status}`);
    }
  }
}

class TwilioProvider implements SmsProvider {
  async sendOtp(mobile: string, code: string): Promise<void> {
    if (!env.twilioAccountSid || !env.twilioAuthToken || !env.twilioFromNumber) {
      throw new Error("Twilio credentials are not configured");
    }
    const to = mobile.startsWith("+") ? mobile : `+91${mobile}`;
    const body = new URLSearchParams({
      To: to,
      From: env.twilioFromNumber,
      Body: `${env.appName} verification code: ${code}`,
    });
    const auth = Buffer.from(`${env.twilioAccountSid}:${env.twilioAuthToken}`).toString("base64");
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${env.twilioAccountSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
      }
    );
    if (!response.ok) {
      throw new Error(`Twilio request failed with status ${response.status}`);
    }
  }
}

export function getSmsProvider(): SmsProvider {
  if (env.smsProvider === "msg91") return new Msg91Provider();
  if (env.smsProvider === "twilio") return new TwilioProvider();
  return new ConsoleSmsProvider();
}
