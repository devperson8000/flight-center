// The plane: 3 rows of 2 seats = 6 chairs. Change these two lines if you rearrange your plane.
export const SEAT_ROWS = 3;
export const SEAT_COLS = ['A', 'B'];
export const SEATS = Array.from({ length: SEAT_ROWS }, (_, i) => SEAT_COLS.map((c) => i + 1 + c)).flat();

// The two front-row seats are First Class and include a small premium-seat surcharge.
export const FIRST_CLASS_SEATS = ['1A', '1B'];
export const FIRST_CLASS_SURCHARGE = 30;

export const BAG_PRICE = 30;
export const MEALS = { none: { label: 'No meal', price: 0 }, snack: { label: 'Snack box', price: 10 }, meal: { label: 'Hot meal', price: 25 } };
export const ticketNo = (ref) => '176-' + ref.split('').map((c) => c.charCodeAt(0) % 10).join('') + '4';
export const boardGroup = (seat) => (parseInt(seat) <= Math.ceil(SEAT_ROWS / 2) ? 'Group 1' : 'Group 2');
