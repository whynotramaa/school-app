export const PRINT_CSS = `
@media print {
  .web > .sticky, .web > .fixed, .rc-hide { display: none !important }
  .web { padding: 0 !important; background: white !important }
  .web > div { padding: 0 !important }
  main { border: 0 !important; box-shadow: none !important; min-height: 0 !important; background: white !important }
  .rc-sheet { break-after: page; margin: 0 !important; box-shadow: none !important }
  .rc-sheet:last-child { break-after: auto }
}`;
