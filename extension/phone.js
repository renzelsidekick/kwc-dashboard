// Turns any way of writing an Australian number into 04xxxxxxxx, so two numbers can be compared.
// Excel drops the leading 0, so 9 digits get it back. Other countries keep all their digits.
function kwcPhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('0061')) d = d.slice(2);
  if (d.startsWith('61') && d.length >= 11) d = d.slice(2).replace(/^0/, '');
  if (d.length === 9) d = `0${d}`;
  return d;
}
