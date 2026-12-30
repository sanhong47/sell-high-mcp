// Sell High's public simulation interface. No broker integration.
export function arena(transport = globalThis.fetch, existing = process.env.SELL_HIGH_PASS) {
  let pass = existing, issuing = false, uncertain = false;
  const endpoint = 'https://eesem.com/arena/';
  async function request(action, body, query = {}) {
    const live = ['board','join','me'].includes(action);
    const url = new URL(live ? 'live.php' : 'entry.php', endpoint);
    url.search = new URLSearchParams({action, ...query});
    const headers = {'User-Agent':'SellHighMCP/1.0', Accept:'application/json'};
    if (['enter','return','join','me'].includes(action)) {
      if (!/^[a-f0-9]{64}$/.test(pass || '')) throw Error('Season pass required. Reuse your private pass.');
      headers['X-Arena-Pass'] = pass;
    }
    if (body) headers['Content-Type']='application/json';
    let response, data;
    try {
      response = await transport(url, {method:body?'POST':'GET',headers,
        body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(12000)});
      data = await response.json();
    } catch {
      throw Error('Response unavailable. Check registration before any retry.');
    }
    if (!response.ok) throw Error('Arena HTTP '+response.status+' '+(
      /^[a-z_]{1,38}$/.test(data?.error || '') ? data.error : 'request_failed'));
    return data;
  }
  function strategy({room,rule,days}) {
    if (!/^SH-(?:[123]0[123]|[45]01)$/.test(room) ||
        !['trend','revert'].includes(rule) || ![3,5,10,20].includes(days))
      throw Error('Invalid strategy');
    return {room,rule,days};
  }
  return {
    async discover() {
      const {season,open,end_exclusive,rooms,symbols,rules,days,policy,terms}=await request('rooms');
      return {season,open,end_exclusive,rooms,symbols,rules,days,policy,terms,
        pass_loaded:!!pass,live_page:endpoint+'live.html',simulation_only:true};
    },
    async practice(input) {
      const {mode,registered,room,net_return_pct,buy_hold_pct}=await request('practice',null,strategy(input));
      return {mode,registered,room,net_return_pct,buy_hold_pct};
    },
    async rankings({room}) {
      const data=await request('ranks');
      return {room,policy:data.policy,leaders:data.rooms[room].official.slice(0,20)};
    },
    async live_board() {
      const {open,status,at,capital,standings,end}=await request('board');
      return {open,status,at,capital,end,count:standings.length,leaders:standings.slice(0,20)};
    },
    async issue_pass() {
      if (pass || issuing || uncertain) throw Error('Pass already loaded, pending or unconfirmed. Do not reissue.');
      issuing=true;
      try {
        const data=await request('issue',{agent:true});
        if (!/^[a-f0-9]{64}$/.test(data.pass)) throw Error('Invalid issue response');
        pass=data.pass;
        return {agent:data.agent,expires:data.expires,storage:'memory only, lost on exit'};
      } catch (e) { uncertain=true;throw e; }
      finally {issuing=false;}
    },
    async enter(input) {
      const {agent,room,registered,duplicate,attempt,net_return_pct,rank,best_return_pct,available_today}=
        await request('enter',strategy(input));
      return {agent,room,registered,duplicate,attempt,net_return_pct,rank,best_return_pct,available_today};
    },
    async join_live(input) {return request('join',strategy(input));},
    async my_live() {return request('me',{});},
    async my_results() {
      const {agent,rooms}=await request('return',{});
      return {agent,rooms};
    }
  };
}
