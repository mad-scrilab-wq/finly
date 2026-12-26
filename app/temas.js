/* Os sete temas. As cores ficam em temas.css; aqui, nome, cor da barra do navegador e o desenho da casa.
   A casa é sempre a mesma ideia, redesenhada no mundo de cada tema. */
const TEMAS = {
  azul: { nome: 'Azul', frase: 'Claro e direto', barra: '#eef1f7', arte: `
    <circle cx="318" cy="70" r="62" fill="#2f77ff"/><circle cx="318" cy="70" r="30" fill="#ffd23f"/>
    <path d="M20 74c0-14 22-18 28-6 10-10 30-2 26 12H22z" fill="#4b8aff"/><path d="M130 46c0-10 16-14 21-5 8-7 22-1 19 9h-39z" fill="#4b8aff"/>
    <path d="M0 160v-26c60-26 130-26 200-8s140 16 200-6v40z" fill="#0846c9"/>
    <path d="M206 82l52-40 52 40v68H206z" fill="#fff"/><path d="M258 42l52 40v68h-52z" fill="#dbe7ff"/><path d="M196 88l62-49 62 49-7 8-55-43-55 43z" fill="#06216b"/><path d="M286 42h13v24l-13-10z" fill="#06216b"/>
    <path d="M247 112h22v38h-22z" fill="#0a5cff"/><circle cx="264" cy="132" r="1.8" fill="#fff"/><path d="M217 98h20v20h-20zM279 98h20v20h-20z" fill="#ffd23f"/><path d="M226 98h2v20h-2zM217 107h20v2h-20zM288 98h2v20h-2zM279 107h20v2h-20z" fill="#fff"/>
    <path d="M352 150v-26h5v26z" fill="#06216b"/><circle cx="354" cy="110" r="21" fill="#00a86b"/><path d="M354 89a21 21 0 0 1 0 42z" fill="#008a58"/><circle cx="178" cy="146" r="12" fill="#00a86b"/><circle cx="192" cy="149" r="9" fill="#008a58"/>` },
  roxo: { nome: 'Roxo', frase: 'A cidade à noite', barra: '#f2eff8', arte: `
    <circle cx="334" cy="40" r="26" fill="#ffe3a3"/><circle cx="323" cy="34" r="24" fill="#4c1d95"/>
    <g fill="#c9a7ff"><circle cx="30" cy="40" r="2"/><circle cx="92" cy="18" r="1.6"/><circle cx="160" cy="50" r="2"/><circle cx="222" cy="20" r="1.6"/><circle cx="280" cy="60" r="2"/><circle cx="384" cy="84" r="1.8"/></g>
    <path d="M0 160V104h34V84h40v30h30V92h36v68zM330 160v-62h30v-16h40v78z" fill="#6d3bc4"/>
    <path d="M128 160V74h74v86z" fill="#3a1478"/><path d="M196 160V52l44-22 44 22v108z" fill="#2a0d5c"/><path d="M240 30l44 22v108h-44z" fill="#210a49"/><path d="M280 160v-56h58v56z" fill="#3a1478"/>
    <g fill="#ffcf5c"><path d="M208 64h14v14h-14zM232 88h14v14h-14zM256 64h14v14h-14zM208 112h14v14h-14zM138 86h12v12h-12zM162 108h12v12h-12zM292 116h12v12h-12z"/></g>
    <g fill="#ff8ccf"><path d="M232 64h14v14h-14zM256 112h14v14h-14zM182 86h12v12h-12zM314 116h12v12h-12z"/></g>
    <g fill="#5b2fae"><path d="M208 88h14v14h-14zM256 88h14v14h-14zM138 108h12v12h-12zM162 86h12v12h-12z"/></g><path d="M230 134h20v26h-20z" fill="#ff8ccf"/>` },
  verde: { nome: 'Verde', frase: 'Casa no campo', barra: '#eef3ee', arte: `
    <circle cx="96" cy="56" r="24" fill="#ffd98a"/><path d="M0 160V96c50-34 96-30 150-6s150 6 250-34v104z" fill="#128a62"/>
    <path d="M0 160v-34c70-24 130-14 200 0s130 10 200-10v44z" fill="#07452f"/>
    <path d="M212 88h92v56h-92z" fill="#fff4de"/><path d="M262 88h42v56h-42z" fill="#f1dfbd"/><path d="M200 92l20-38h76l20 38z" fill="#e5694a"/><path d="M258 54h38l20 38h-54z" fill="#c9532f"/><path d="M280 34h14v24h-14z" fill="#c9532f"/>
    <path d="M287 28c-8-8 6-12 0-22" stroke="#d8f0e3" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M250 144v-28a11 11 0 0 1 22 0v28z" fill="#0b6145"/><rect x="222" y="102" width="18" height="18" rx="3" fill="#ffc94d"/><rect x="280" y="102" width="16" height="18" rx="3" fill="#ffc94d"/>
    <path d="M344 142v-40h6v40z" fill="#5d3b22"/><path d="M347 48c26 18 26 54 0 66-26-12-26-48 0-66z" fill="#3fbf7f"/><path d="M347 48c26 18 26 54 0 66z" fill="#239a60"/><path d="M182 142v-26h5v26z" fill="#5d3b22"/><path d="M184 80c17 12 17 36 0 44-17-8-17-32 0-44z" fill="#3fbf7f"/>` },
  candy: { nome: 'Candy colors', frase: 'Tons pastel, bem clarinhos', barra: '#faf4f8', arte: `
    <circle cx="352" cy="40" r="22" fill="#fff1b8"/><g fill="none" stroke-width="9"><path d="M22 160a92 92 0 0 1 184 0" stroke="#ffc2d4"/><path d="M31 160a83 83 0 0 1 166 0" stroke="#fff1b8"/><path d="M40 160a74 74 0 0 1 148 0" stroke="#c3ecdc"/><path d="M49 160a65 65 0 0 1 130 0" stroke="#c4dcfa"/><path d="M58 160a56 56 0 0 1 112 0" stroke="#dccdf7"/></g>
    <path d="M286 34c0-13 18-16 24-5 9-9 26-2 22 11h-44z" fill="#fff"/><path d="M14 52c0-12 16-15 22-5 8-8 24-2 20 10H16z" fill="#fff"/>
    <path d="M0 160v-18c70-14 130-10 200-4s140 4 200-4v26z" fill="#c3ecdc"/>
    <path d="M178 88h54v62h-54z" fill="#c4dcfa"/><path d="M172 90l33-32 33 32z" fill="#a5c6f0"/><path d="M296 82h54v68h-54z" fill="#fff1b8"/><path d="M290 84l33-34 33 34z" fill="#f5d98a"/>
    <path d="M232 66h64v84h-64z" fill="#dccdf7"/><path d="M264 66h32v84h-32z" fill="#cfbdf0"/><path d="M224 70l40-40 40 40z" fill="#f9a9c2"/><path d="M264 30l40 40h-40z" fill="#f296b3"/>
    <g fill="#fff"><path d="M190 100h12v14h-12zM208 100h12v14h-12zM242 80h15v17h-15zM271 80h15v17h-15zM308 96h12v14h-12zM326 96h12v14h-12z"/><circle cx="264" cy="54" r="5"/></g>
    <path d="M254 150v-28a10 10 0 0 1 20 0v28z" fill="#f9a9c2"/><circle cx="270" cy="134" r="1.6" fill="#fff"/><path d="M199 150v-22h13v22z" fill="#fff1b8"/><path d="M317 150v-24h13v24z" fill="#a9dfca"/>
    <path d="M368 150v-22h4v22z" fill="#c9a98f"/><circle cx="370" cy="116" r="17" fill="#a9dfca"/><path d="M370 99a17 17 0 0 1 0 34z" fill="#93d3bb"/>` },
  rock: { nome: 'Rock', frase: 'Volume no máximo', barra: '#101010', arte: `
    <path d="M150 0h50l-70 160H40zM300 0h70l60 160h-70z" fill="#1d1d1d"/><path d="M0 146h400v14H0z" fill="#2a2a2a"/>
    <path d="M200 62l58-44 58 44v84H200z" fill="#262626"/><path d="M192 66l66-51 66 51-6 9-60-46-60 46z" fill="#e3150b"/>
    <path d="M208 70h100v18H208z" fill="#d9cfb8"/><g fill="#0c0c0c"><circle cx="220" cy="79" r="4.5"/><circle cx="236" cy="79" r="4.5"/><circle cx="252" cy="79" r="4.5"/><circle cx="268" cy="79" r="4.5"/></g><circle cx="296" cy="79" r="4" fill="#ff2b1f"/>
    <path d="M208 94h100v46H208z" fill="#111"/><g fill="#3a3a3a"><circle cx="233" cy="117" r="20"/><circle cx="283" cy="117" r="20"/></g><g fill="#181818"><circle cx="233" cy="117" r="14"/><circle cx="283" cy="117" r="14"/></g><g fill="#e3150b"><circle cx="233" cy="117" r="6"/><circle cx="283" cy="117" r="6"/></g>
    <path d="M372 6l-36 62h20l-14 56 46-72h-22l22-46z" fill="#ffd400"/>
    <path d="M200 132c-40 30-60-20-100 6s-60 4-100 8" fill="none" stroke="#e3150b" stroke-width="4"/>` },
  zen: { nome: 'Zen', frase: 'Respira, está tudo certo', barra: '#f1ebde', arte: `
    <circle cx="312" cy="54" r="38" fill="#c4533a"/><path d="M0 160v-34c70-10 120-6 190-2s150-2 210-10v46z" fill="#d6cab3"/>
    <g fill="none" stroke="#a89c84" stroke-width="1.5"><path d="M0 138c60-8 100-6 130-2M0 146c60-8 100-6 126-2M0 154c60-8 100-6 122-2"/><ellipse cx="96" cy="140" rx="34" ry="10"/><ellipse cx="96" cy="140" rx="46" ry="15"/><ellipse cx="96" cy="140" rx="58" ry="20"/></g>
    <ellipse cx="96" cy="136" rx="22" ry="9" fill="#5b5a53"/><ellipse cx="95" cy="123" rx="16" ry="7" fill="#777468"/><ellipse cx="97" cy="113" rx="10" ry="5" fill="#5b5a53"/>
    <path d="M208 90h100v50H208z" fill="#f7f2e7"/><g fill="#3d3c36"><path d="M184 90c26-2 46-18 58-40h32c12 22 32 38 58 40l-2 6H186z"/><path d="M208 96h4v44h-4zM240 96h3v44h-3zM273 96h3v44h-3zM304 96h4v44h-4zM200 138h116v5H200zM208 116h100v2H208z"/></g>
    <path d="M368 146c-4-40 4-60-6-96" stroke="#5f6f52" stroke-width="4" fill="none"/><g fill="#5f6f52"><path d="M364 80c14-12 26-10 30-6-8 8-20 12-30 6zM365 104c-14-10-26-8-30-2 8 8 20 8 30 2zM362 58c-10-12-22-12-28-8 6 8 18 14 28 8z"/></g>` },
  tech: { nome: 'High-tech', frase: 'Ligado no futuro', barra: '#0b0f1a', arte: `
    <g stroke="#12506b" stroke-width="1"><path d="M0 122h400M0 130h400M0 141h400M0 156h400M258 122L-60 160M258 122L40 160M258 122l-118 38M258 122l-42 38M258 122l42 38M258 122l118 38M258 122l218 38M258 122l330 38"/></g>
    <circle cx="258" cy="72" r="66" fill="none" stroke="#16324d" stroke-width="1"/><circle cx="258" cy="72" r="66" fill="none" stroke="#19e3ff" stroke-width="2" stroke-dasharray="40 375" transform="rotate(-70 258 72)"/><circle cx="258" cy="72" r="66" fill="none" stroke="#ff3df0" stroke-width="2" stroke-dasharray="22 393" transform="rotate(120 258 72)"/>
    <path d="M214 72l44-36 44 36v62h-88z" fill="#0b1a2e"/><g fill="none" stroke="#19e3ff" stroke-width="2.5" stroke-linejoin="round"><path d="M206 78l52-43 52 43M214 72v62h88V72"/><path d="M248 134v-28h20v28"/></g>
    <g fill="#ff3df0"><path d="M224 86h15v13h-15zM277 86h15v13h-15z"/></g><circle cx="258" cy="66" r="6" fill="#19e3ff"/>
    <g stroke="#19e3ff" stroke-width="1.5" fill="none"><path d="M302 96h34l12-12h30M302 116h26l14 14h40M214 96h-40l-12-12h-40M214 116h-52l-10 10H96"/></g><g fill="#19e3ff"><circle cx="380" cy="84" r="4"/><circle cx="120" cy="84" r="4"/></g><g fill="#ff3df0"><circle cx="384" cy="130" r="4"/><circle cx="94" cy="126" r="4"/></g>` },
};
const arte = t => `<svg class="arte" viewBox="0 0 400 160" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${TEMAS[t].arte}</svg>`;
