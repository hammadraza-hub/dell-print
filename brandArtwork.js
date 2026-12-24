// Vector redraw of the supplied phone/printer/Wi-Fi logo.
function createLogoSvg(c, background = false) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${background ? `<rect width="1024" height="1024" fill="${c.iconBackground}"/>` : ''}
  <g fill="${c.blue}">
    <rect x="160" y="211" width="326" height="621" rx="50"/>
    <rect x="185" y="281" width="276" height="464" rx="12" fill="${c.paper}"/>
    <rect x="280" y="241" width="86" height="14" rx="7" fill="${c.paper}"/>
    <g fill="none" stroke="${c.blue}" stroke-width="26" stroke-linecap="round">
      <path d="M493 186Q603 91 713 186"/><path d="M531 225Q603 165 676 225"/><path d="M568 264Q603 235 637 264"/>
    </g>
    <path d="M409 424H739Q756 424 756 441V510H392V441Q392 424 409 424Z"/>
    <path d="M427 510V326H653L721 393V510" fill="${c.paper}" stroke="${c.blue}" stroke-width="17" stroke-linejoin="round"/>
    <path d="M653 326V381Q653 398 670 398H721Z" fill="${c.fold}" stroke="${c.blue}" stroke-width="15" stroke-linejoin="round"/>
    <path d="M435 493H713V510H435Z" fill="${c.strip}"/>
    <path d="M270 581H878V766Q878 810 834 810H314Q270 810 270 766Z" fill="${c.paper}"/>
    <path d="M375 510H774V527H375Z" fill="${c.paper}"/>
    <path d="M286 581L322 514Q330 497 350 497H375L338 581Z"/>
    <path d="M379 527H768L792 581H356Z"/>
    <path d="M774 497H799Q820 497 831 518L862 581H810Z"/>
    <path d="M285 597H863V764Q863 794 833 794H776V714Q776 685 747 685H401Q372 685 372 714V794H315Q285 794 285 764Z"/>
    <rect x="784" y="626" width="46" height="20" rx="10" fill="${c.paper}"/>
    <path d="M389 751H759V794H389Z"/>
    <path d="M431 712H717L753 896H396Z" fill="${c.paper}"/>
    <path d="M431 720H717L721 741H427Z" fill="${c.strip}"/>
    <path d="M431 712H717L753 896H396Z" fill="none" stroke="${c.blue}" stroke-width="17" stroke-linejoin="round"/>
    <g fill="none" stroke="${c.blue}" stroke-width="18" stroke-linecap="round">
      <path d="M548 773Q574 797 601 773"/><path d="M520 802Q574 847 628 802"/><path d="M492 831Q574 896 656 831"/>
    </g>
  </g></svg>`
}
module.exports = { createLogoSvg }
