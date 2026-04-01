import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { user1Phone, user2Phone, movieName, city, matchId } = await req.json();

    const twilioSid = process.env.TWILIO_ACCOUNT_SID;
    const twilioToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioFrom = process.env.TWILIO_WHATSAPP_FROM;

    if (!twilioSid || !twilioToken || !twilioFrom ||
        twilioSid === 'your_twilio_account_sid') {
      // Mock response for development
      console.log(`[WhatsApp Mock] Match notification sent for ${movieName} in ${city}`);
      console.log(`  To: +91${user1Phone}, +91${user2Phone}`);
      return NextResponse.json({
        success: true,
        mock: true,
        message: 'WhatsApp notification mocked (no Twilio credentials)',
      });
    }

    const messageBody = `🎬 *MovieMate Match!*\n\nYou have found a movie partner for *"${movieName}"* in *${city}*!\n\nOpen the app to start chatting. 💬\n\n_MovieMate – Find your perfect movie partner_`;

    const sendToUser = async (phone: string) => {
      const formData = new URLSearchParams({
        From: twilioFrom,
        To: `whatsapp:+91${phone}`,
        Body: messageBody,
      });

      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: formData.toString(),
        }
      );

      if (!response.ok) {
        const err = await response.text();
        throw new Error(`Twilio API error: ${err}`);
      }

      return response.json();
    };

    const results = await Promise.allSettled([
      sendToUser(user1Phone),
      sendToUser(user2Phone),
    ]);

    const failures = results.filter(r => r.status === 'rejected');
    if (failures.length > 0) {
      console.error('Some WhatsApp messages failed:', failures);
    }

    return NextResponse.json({
      success: true,
      sent: results.filter(r => r.status === 'fulfilled').length,
      failed: failures.length,
    });

  } catch (error: any) {
    console.error('WhatsApp API error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
