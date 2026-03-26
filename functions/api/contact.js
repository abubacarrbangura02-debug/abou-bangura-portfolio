// functions/api/contact.js
// Cloudflare Pages Function — handles contact form submissions
// Saves to Supabase PostgreSQL and sends email notification

export async function onRequestPost(context) {
  const { request, env } = context;

  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  try {
    const body = await request.json();
    const { firstName, lastName, email, subject, message } = body;

    // Validate required fields
    if (!firstName || !email || !message) {
      return new Response(
        JSON.stringify({ error: 'First name, email, and message are required.' }),
        { status: 400, headers: corsHeaders }
      );
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(
        JSON.stringify({ error: 'Please provide a valid email address.' }),
        { status: 400, headers: corsHeaders }
      );
    }

    // Save to Supabase
    const supabaseUrl = env.SUPABASE_URL;
    const supabaseKey = env.SUPABASE_ANON_KEY;

    const dbResponse = await fetch(`${supabaseUrl}/rest/v1/contact_messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Prefer': 'return=minimal',
      },
      body: JSON.stringify({
        first_name: firstName,
        last_name: lastName || '',
        email: email,
        subject: subject || 'Portfolio Inquiry',
        message: message,
        created_at: new Date().toISOString(),
        source: 'portfolio_website',
      }),
    });

    if (!dbResponse.ok) {
      const errText = await dbResponse.text();
      console.error('Supabase error:', errText);
      return new Response(
        JSON.stringify({ error: 'Failed to save message. Please try again.' }),
        { status: 500, headers: corsHeaders }
      );
    }

    // Track visitor/analytics in Supabase
    await fetch(`${supabaseUrl}/rest/v1/portfolio_visits`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Prefer': 'return=minimal',
      },
      body: JSON.stringify({
        event: 'contact_form_submission',
        email_hash: btoa(email).slice(0, 12),
        timestamp: new Date().toISOString(),
      }),
    }).catch(() => {}); // Analytics failure is non-blocking

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Your message has been sent successfully! Abou will respond within 24–48 hours.',
      }),
      { status: 200, headers: corsHeaders }
    );

  } catch (err) {
    console.error('Worker error:', err);
    return new Response(
      JSON.stringify({ error: 'Server error. Please email directly: bit.edu.gm@gmail.com' }),
      { status: 500, headers: corsHeaders }
    );
  }
}

// Handle OPTIONS preflight
export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
