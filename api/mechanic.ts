type ApiMessage = { role: 'user' | 'assistant'; content: string };
type ApiRequest = { language?: 'ar'|'fr'|'en'; vehicle?: Record<string, unknown>; messages?: ApiMessage[] };

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') { res.setHeader('Allow','POST'); return res.status(405).json({error:'Method not allowed'}); }
  const authorization = String(req.headers.authorization || '');
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!token) return res.status(401).json({error:'Sign in is required.'});

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://wgubtckuwyoyrxvzoczw.supabase.co';
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseKey) return res.status(503).json({error:'Authentication verification is not configured on the server.'});
  try {
    const auth = await fetch(supabaseUrl + '/auth/v1/user', {headers:{apikey:supabaseKey,Authorization:'Bearer '+token}});
    if (!auth.ok) return res.status(401).json({error:'Your session is invalid. Please sign in again.'});
    const user = await auth.json();
    if (!user?.id) return res.status(401).json({error:'Unable to verify your account.'});
  } catch { return res.status(503).json({error:'Authentication service is temporarily unavailable.'}); }

  const apiKey = process.env.AI_GATEWAY_API_KEY;
  if (!apiKey) return res.status(503).json({error:'AI service is not configured. Add AI_GATEWAY_API_KEY in Vercel environment variables.'});
  const body = (req.body || {}) as ApiRequest;
  const vehicle = body.vehicle || {};
  const messages = Array.isArray(body.messages) ? body.messages.slice(-16).filter(m => m && (m.role==='user'||m.role==='assistant') && typeof m.content==='string').map(m=>({role:m.role,content:m.content.slice(0,3000)})) : [];
  if (!messages.length || messages[messages.length-1].role!=='user') return res.status(400).json({error:'Enter a question or symptom first.'});

  const language = body.language === 'fr' ? 'French' : body.language === 'en' ? 'English' : 'Tunisian Arabic (Derja), using clear Arabic script';
  const vehicleContext = Object.entries(vehicle).filter(([,v])=>v!==null&&v!==undefined&&String(v).trim()!=='').map(([k,v])=>k+': '+String(v)).join('\n');
  const system = `You are TUNCAR AI Mechanic, a careful automotive diagnostic assistant for vehicle owners. Respond in ${language}. Vehicle context supplied by the user:\n${vehicleContext || 'No confirmed vehicle details.'}\n\nRules: 1) Treat diagnosis as hypotheses, not certainty; rank likely causes and explain evidence. 2) Ask concise follow-up questions when symptoms are insufficient. 3) Give safe, ordered checks that a competent owner can perform; distinguish DIY checks from workshop work. 4) Never invent OEM part numbers, compatibility, torque values, wiring pinouts, service intervals, or manual citations. If unverified, say so and request VIN/engine code or advise checking manufacturer data. 5) For brake, steering, fuel leak, severe overheating, oil-pressure warning, smoke/fire, or high-voltage hazards, clearly advise stopping the vehicle and seeking professional help. 6) Explain OBD codes as clues, not proof that a named part has failed. 7) Do not claim access to CHARM, LEMON or proprietary service manuals. 8) Be practical and concise for Tunisia; mention when local climate, fuel quality or parts availability may matter only if relevant.`;
  try {
    const upstream = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method:'POST', headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},
      body:JSON.stringify({model:process.env.TUNCAR_AI_MODEL||'openai/gpt-5.5',messages:[{role:'system',content:system},...messages],temperature:0.25,max_tokens:900})
    });
    const data = await upstream.json().catch(()=>({}));
    if (!upstream.ok) return res.status(upstream.status>=500?502:400).json({error:data?.error?.message||'The AI provider could not complete this diagnosis.'});
    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply!=='string'||!reply.trim()) return res.status(502).json({error:'The AI provider returned an empty response.'});
    return res.status(200).json({reply:reply.trim()});
  } catch { return res.status(502).json({error:'The AI service is temporarily unavailable.'}); }
}
