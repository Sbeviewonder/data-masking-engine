const samples = [
  {language:"English", text:"Maya Sample can be reached at maya@example.test. Please send invoice INV-2041 to Maya Sample.", expected:["Maya Sample","maya@example.test"]},
  {language:"Français", text:"Élodie Exemple attend le devis à elodie@example.test. Appeler le +33 1 00 00 00 00.", expected:["Élodie Exemple","elodie@example.test","+33 1 00 00 00 00"]},
  {language:"English", text:"Our contact is Jordan Fiction. The stockroom reference is REF-3099.", expected:["Jordan Fiction"]},
  {language:"Français", text:"Le dossier REF-3002 a été préparé pour la société Démo Atelier.", expected:[]},
  {language:"English", text:"Call (613) 555-0145 or email team@example.test. Keep tracking code REF-2026.", expected:["(613) 555-0145","team@example.test"]},
  {language:"Français", text:"Prendre rendez-vous avec Nora Imaginaire. Le devis INV-1042 est prêt.", expected:["Nora Imaginaire"]}
];
const detectorRules = [
  {kind:"EMAIL", pattern:/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu},
  {kind:"PHONE", pattern:/(?<![\p{L}\d])(?:(?:\+33|0)[ .-]?[1-9](?:[ .-]?\d{2}){4}|(?:\+1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4})(?!\d)/gu},
  {kind:"PERSON", pattern:/(?<!\p{L})(?:Maya Sample|Élodie Exemple)(?!\p{L})/giu},
  {kind:"REFERENCE", strictOnly:true, pattern:/\b(?:INV|REF)-\d{4}\b/gu}
];

const maskExamples = [
  {
    language:"en",
    input:"Draft a follow-up email to Maya Sample at maya@example.test. Confirm that quote INV-2041 will be ready Friday and include the callback number.",
    context:"Quote INV-2041 for Maya Sample will be ready Friday. Callback: (613) 555-0145."
  },
  {
    language:"fr",
    input:"Rédige un courriel de suivi à Élodie Exemple (elodie@example.test). Confirme que le devis INV-2041 sera prêt vendredi et indique le numéro de rappel.",
    context:"Le devis INV-2041 d’Élodie Exemple sera prêt vendredi. Numéro de rappel : +33 1 00 00 00 00."
  }
];

function maskText(text, mode, state) {
  const found = detectorRules.flatMap(({kind, pattern, strictOnly}) =>
    strictOnly && mode !== "strict" ? [] : [...text.matchAll(pattern)].map(match => ({
      kind, value:match[0], start:match.index, end:match.index+match[0].length
    }))
  ).sort((a,b) => a.start-b.start || b.end-a.end);
  const {counts,values,source} = state;
  let offset = 0;
  let payload = "";
  for (const {kind,value,start,end} of found) {
    if (start < offset) continue;
    if (!values.has(value)) {
      const count = (counts.get(kind) || 0)+1;
      counts.set(kind,count);
      let token = "__" + kind + "_" + count + "__";
      while (source.includes(token)) token = "_" + token;
      values.set(value, token);
    }
    payload += text.slice(offset,start) + values.get(value);
    offset = end;
  }
  payload += text.slice(offset);
  return payload;
}

function reverseMap(values) {
  return new Map([...values].map(([value,token]) => [token,value]));
}

function mask(text, mode) {
  const state = {source:text,counts:new Map(),values:new Map()};
  return {payload:maskText(text,mode,state),tokens:reverseMap(state.values)};
}

function maskRequest(input, context, mode) {
  const state = {source:input+"\n"+context,counts:new Map(),values:new Map()};
  const payload = {
    user_request:maskText(input,mode,state),
    retrieved_context:maskText(context,mode,state)
  };
  return {payload,tokens:reverseMap(state.values)};
}

function simulateProvider(payload, language) {
  const person = payload.user_request.match(/_+PERSON_\d+__/)?.[0];
  const email = payload.user_request.match(/_+EMAIL_\d+__/)?.[0];
  const phone = payload.retrieved_context.match(/_+PHONE_\d+__/)?.[0];
  const reference = payload.retrieved_context.match(/_+REFERENCE_\d+__|\bINV-\d{4}\b/)?.[0];
  const usesContext = language === "fr"
    ? /devis/i.test(payload.user_request) && /prêt vendredi/i.test(payload.retrieved_context)
    : /quote/i.test(payload.user_request) && /ready Friday/i.test(payload.retrieved_context);
  if (!person || !email || !phone || !reference || !usesContext) {
    return language === "fr"
      ? "Ce scénario de démonstration a besoin d’un destinataire reconnu et du contexte du devis."
      : "This demo template needs a recognized recipient and the quote context.";
  }
  return language === "fr"
    ? "À : "+email+"\nObjet : suivi du devis "+reference+"\n\nBonjour "+person+",\n\nVotre devis sera prêt vendredi. Vous pouvez me joindre au "+phone+" pour toute question."
    : "To: "+email+"\nSubject: Quote "+reference+" follow-up\n\nHi "+person+",\n\nYour quote will be ready Friday. You can reach me at "+phone+" with any questions.";
}

function restore(payload, tokens) {
  const pattern = /_+[\p{Lu}]+_\d+__/gu;
  return payload.replace(pattern, match => tokens.get(match) ?? match);
}

function benchmark(mode) {
  const totals = {matched:0, missed:0, extra:0};
  for (const {text,expected} of samples) {
    const actual = new Set(mask(text,mode).tokens.values());
    const reference = new Set(expected);
    totals.matched += expected.filter(value => actual.has(value)).length;
    totals.missed += expected.filter(value => !actual.has(value)).length;
    totals.extra += [...actual].filter(value => !reference.has(value)).length;
  }
  return totals;
}

function modelCost(input, output, price) {
  return (input*price[0]+output*price[1])/1e6;
}

export { maskExamples, maskRequest, simulateProvider, restore, benchmark, modelCost };
