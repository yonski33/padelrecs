// The pop mocks' own Google Fonts link (pickleballrecs-handoff prototypes): the site does not load Inter 500/800.
const HREF = "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@800&family=Bricolage+Grotesque:wght@800&family=Inter:wght@400;500;600;700;800&display=swap";
export const PopFonts = () => <link rel="stylesheet" href={HREF} precedence="default"/>;
