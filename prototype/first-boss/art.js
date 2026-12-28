// Small ingredient illustrations and the incubation chamber.
function token(k){
const paths={
 egg:'<path fill="#fff7db" d="M32 4C18 4 8 29 9 40Q11 60 32 60T55 40C56 29 46 4 32 4Z"/><path fill="#48ddba" d="M9 37L19 43 26 38 33 45 43 38 48 42 55 37Q55 60 32 60T9 37Z"/><path fill="#ffb71d" stroke="none" d="M32 14l4 7 8 1-6 6 1 8-7-4-7 4 1-8-6-6 8-1Z"/>',
 shell:'<path fill="#ffda61" d="M9 27L19 36 27 22 39 37 49 23 57 33Q56 57 33 57T9 27Z"/><path d="M14 16L11 11M30 13V5M44 11l6-6" />',
 boss:'<path fill="#ff7745" d="M8 13L22 19Q32 12 42 19L56 13 53 33 58 45 46 56H18L6 45 11 33Z"/><path fill="#ffe058" d="M10 29L28 35Q19 48 10 29M54 29L36 35Q45 48 54 29M23 49H41L32 44Z"/>',
 lab:'<path fill="#ebfcff" d="M24 7H40V26L55 48Q59 57 48 57H15Q5 57 10 47L24 26Z"/><path fill="#37dec6" d="M17 37Q23 31 33 37T47 37L55 48Q59 57 48 57H15Q5 57 10 47Z"/><rect x="20" y="4" width="24" height="8" rx="4" fill="#ffca46"/><circle cx="26" cy="44" r="2" stroke="none" fill="white"/><circle cx="37" cy="49" r="3" stroke="none" fill="white"/>',
 battle:'<path fill="#effaff" d="M8 6L20 10 50 43 42 50 10 19Z"/><path d="M54 56L42 44M35 52L52 35" stroke-width="7"/><path fill="#ffc441" d="M56 6L44 10 14 43 22 50 54 19Z"/><path d="M10 56L22 44M29 52L12 35" stroke-width="7"/>',
 atlas:'<path fill="#ffbd4c" d="M8 13Q8 7 15 7H53V55H14Q8 55 8 49Z"/><path d="M53 46H14Q8 46 8 51T14 56H53Z" fill="#fff8db"/><path d="M17 8V46"/><path fill="#fff3c3" d="M29 31Q37 15 45 31Q50 39 37 37Q25 39 29 31Z"/><path d="M28 23v-1M36 19v-1M45 22v-1" stroke-width="5"/>',
 lock:'<path d="M19 29V19C19 2 45 2 45 19V29" stroke-width="7"/><rect x="10" y="24" width="44" height="34" rx="9" fill="#d6d4ee"/><path d="M32 37V46" stroke-width="6"/>',
 霸王龙:'<path fill="#ffb242" d="M16 13L9 10 11 22 3 23 9 33 3 37 13 43Z"/><path d="M16 55Q12 46 9 33C6 9 34 1 45 15L52 21Q61 22 60 33L56 40H33L49 49Q39 60 16 55Z" fill="#9ee451"/><path fill="#ff9391" d="M56 37L49 49H29L24 36Z"/><path fill="#fff" d="M30 37L35 44 39 37 46 44 49 37Z" stroke-width="1.7"/><ellipse cx="30" cy="22" rx="4" ry="6" fill="#332747"/><path d="M52 28v1"/><circle cx="29" cy="20" r="2" fill="white" stroke="none"/><path d="M18 32h6" stroke="#ff8a76" stroke-width="5"/>',
 鳄鱼:'<path fill="#45cca1" d="M9 50L4 29 11 26C10 8 25 7 29 18Q34 5 44 17L46 27 54 27Q62 27 60 42T48 53H20Z"/><path d="M17 39Q34 43 59 38Q57 54 47 54H25Q14 53 17 39" fill="#fff8c7"/><path fill="white" d="M26 41L31 47 35 41M42 41L47 46 50 40"/><path d="M21 21v3M37 20v3M52 32v1" stroke-width="5"/><path d="M14 32h6" stroke="#ff9480" stroke-width="4"/>',
 章鱼:'<path fill="#ff899b" d="M15 40C-3 4 62-9 51 38C60 31 65 45 55 49Q57 61 41 54Q31 65 23 55Q7 60 9 50C1 50 1 37 9 39Z"/><path d="M19 30V27M43 30V27" stroke-width="5"/><path d="M23 55L25 49M41 54L40 50M9 50L13 46M55 49L51 45"/><circle cx="31" cy="36" r="6" fill="#ff6175"/><circle cx="31" cy="36" r="1"/><path d="M20 18Q24 13 29 13" stroke="white" stroke-width="4"/>',
 手机:'<g transform="rotate(12 32 32)"><rect x="12" y="3" width="40" height="58" rx="8" fill="#6f56b3"/><rect x="12" y="3" width="36" height="56" rx="7" fill="#a38afa"/><rect x="16" y="8" width="28" height="42" rx="4" fill="#83defb"/><path d="M27 9h7M29 54h2" stroke-width="4"/><path d="M22 23l5-5M23 35L38 20" stroke="white" stroke-width="4"/></g>',
 马桶:'<path fill="#fff" d="M32 7Q31 4 38 4H55Q59 4 58 10V36H36Z"/><path d="M31 10H58M45 16h6"/><path fill="#e1ebff" d="M9 30Q10 43 25 47L22 58H51L48 44Q58 40 57 30Z"/><ellipse cx="31" cy="30" rx="27" ry="8" fill="#fff"/><ellipse cx="31" cy="30" rx="18" ry="4" fill="#6bdff3" stroke-width="2"/>',
 冰淇淋:'<path fill="#ffbf6e" d="M17 31L31 61 47 31Z"/><path d="M26 39L35 50M40 39L29 50" stroke="#c0773d" stroke-width="2"/><path fill="#ff97bf" d="M15 25Q11 10 31 9T48 25C59 26 55 43 43 37Q33 45 26 37C12 46 4 30 15 25Z"/><path d="M21 21l3-3M37 23l3 3" stroke="white" stroke-width="4"/><circle cx="33" cy="9" r="6" fill="#ff5251"/>',
 飞碟:'<g transform="rotate(-12 32 32)"><ellipse cx="33" cy="38" rx="20" ry="14" fill="#7564db"/><ellipse cx="32" cy="34" rx="29" ry="11" fill="#ac8afa"/><path d="M15 31C15 3 49 3 49 31Q32 40 15 31Z" fill="#74f1ee"/><path d="M23 24L28 19" stroke="white" stroke-width="4"/><path d="M10 34l1 1M31 40h2M52 35l1-1" stroke="#fff178" stroke-width="5"/></g>',
 不添加:'<circle cx="32" cy="32" r="24" fill="#fff" stroke-width="5"/><path d="M16 49L48 15" stroke-width="6"/>',
 闪电:'<path fill="#ffd531" d="M31 4H52L37 25H54L17 61 27 35H9Z"/>',
 冰晶:'<path fill="#7de7ff" d="M30 3L54 23 43 51 24 60 8 30Z"/><path d="M30 3L24 32 43 51M24 32L54 23M24 32L8 30M24 32V60" stroke-width="2"/>'
}
return '<svg aria-hidden="true" class="token" viewBox="0 0 64 64" stroke="#31294f" stroke-width="3.1" fill="none" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>'
}

function room(){
return `<svg class="room" viewBox="0 0 660 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs>
<linearGradient id="sea" x2="0" y2="1"><stop stop-color="#4fb9f8"/><stop offset=".68" stop-color="#bdfffb"/><stop offset="1" stop-color="#80ccd9"/></linearGradient>
<linearGradient id="bench" x2="0" y2="1"><stop stop-color="#8ddbed"/><stop offset="1" stop-color="#5e9ad8"/></linearGradient>
<radialGradient id="energy"><stop stop-color="#fff"/><stop offset=".54" stop-color="#fff7a2"/><stop offset="1" stop-color="#6cffff"/></radialGradient>
<g id="flask" stroke="#38658e" stroke-width="3" stroke-linejoin="round"><path d="M-9-75H9V-47L25-10Q25 0 15 0H-15Q-25 0-25-10L-9-47Z" fill="#efffff"/><path d="M-18-25Q-13-30 0-25T18-25L25-10Q25 0 15 0H-15Q-25 0-25-10Z" fill="currentColor"/><path d="M-11-73H11" stroke-width="7"/><path d="M-11-15L-8-22" stroke="white" stroke-width="5" stroke-linecap="round"/></g>
<g id="rig" stroke="#345682" stroke-width="4">
<path d="M0 15Q104 197 178 6M33 4Q148 116 254-15" stroke="#455582" fill="none" stroke-width="7"/>
<path d="M62-20L85 66 121 83 68 175 36 279-12 297V-28Z" fill="#81bce5"/>
<path d="M-3 311V-16H42L76 72 35 181 24 309Z" fill="#ddf7ff"/>
<path d="M13 164L44 74 26 34" fill="none" stroke="#a6d7ea" stroke-width="21"/>
<circle cx="86" cy="70" r="32" fill="#e6fcff"/><circle cx="86" cy="70" r="16" fill="#68dad7"/>
<path d="M56 202L72 148 92 154 77 206Z" fill="#ffc349"/><path d="M68 186L75 161" stroke="#fff4b4" stroke-width="6"/>
<rect x="-10" y="280" width="110" height="136" rx="16" fill="#6ea4d4"/><rect x="-31" y="287" width="130" height="103" rx="15" fill="#e8f7ff"/>
<rect x="2" y="304" width="73" height="48" rx="8" fill="#395280"/>
<path d="M6 332H21L29 318 36 340 48 322 58 332H70" stroke="#65ffe1" fill="none"/>
<circle cx="21" cy="370" r="7" fill="#ffac45"/><circle cx="49" cy="370" r="7" fill="#ff7d86"/>
<use href="#flask" x="28" y="279" color="#cf94ff"/><use href="#flask" transform="translate(79,280) scale(.68)" color="#ff9976"/>
</g>
</defs>
<rect width="660" height="560" fill="url(#sea)"/>
<path d="M0 216H104Q108 169 146 183C154 138 219 133 224 185Q259 167 273 211H401Q424 120 494 163Q520 119 561 173L660 179V355H0Z" fill="#ffffff" opacity=".82"/>
<path d="M0 330Q120 191 247 295T463 264T660 289V404H0Z" fill="#75dbde"/>
<path d="M0 360Q95 249 272 320T530 307T660 332V416H0Z" fill="#50c3c8"/>
<path d="M52 0H410L208 375H0M535 0H580L367 375H330" fill="white" opacity=".18"/>
<path d="M0 383Q330 321 660 383V560H0Z" stroke="#385383" stroke-width="5" fill="url(#bench)"/>
<path d="M0 498H660M215 364L22 560M445 364L638 560" stroke="#ccfcff" opacity=".45" stroke-width="4"/>
<use href="#rig"/><use href="#rig" transform="translate(660,0) scale(-1,1)"/>
<g stroke="#37365d" stroke-width="5">
<path d="M-10 0Q330 69 670 0V-13H-10Z" fill="#e2fcff"/>
<path d="M211-9L244 50Q330 70 416 50L449-9Z" fill="#5a84bb"/><ellipse cx="330" cy="53" rx="89" ry="16" fill="#7affeb"/>
<ellipse cx="330" cy="450" rx="241" ry="68" fill="#3e6ca5" stroke="none"/>
<path d="M104 393V429C104 517 556 517 556 429V393Z" fill="#524a85"/>
<path d="M94 390V417C94 506 566 506 566 417V390Z" fill="#ffb532"/>
<path d="M99 396V412C99 486 561 486 561 412V396Z" fill="#eafaff"/>
<ellipse cx="330" cy="395" rx="237" ry="64" fill="#d7f1ff"/>
<ellipse cx="330" cy="392" rx="205" ry="52" fill="#4560a2"/>
<ellipse cx="330" cy="389" rx="191" ry="45" fill="url(#energy)"/>
<path d="M277 461Q330 466 383 461L375 491Q330 496 285 491Z" fill="#383360"/>
<path d="M303 478h54" stroke="#72fee4" stroke-width="9" stroke-linecap="round" stroke-dasharray="10 13"/>
</g>
<path d="M251 55L151 390Q330 469 509 390L409 55Z" fill="#d9ffff" opacity=".27"/>
<g fill="#fff" opacity=".88">${Array.from({length:18},(_,i)=>'<path transform="translate('+(145+i*217%376)+' '+(85+i*71%295)+') scale('+(.33+i%5*.15)+')" d="M0-14Q1-1 11 0Q1 0 0 14Q-1 0-11 0Q-1-1 0-14"/>').join('')}</g></svg>`
}
