import {arena} from './arena.mjs';
const api=arena();
const {open,rooms,end_exclusive}=await api.discover();
console.log({open,end_exclusive,rooms});
if (open) console.log(await api.practice({room:'SH-101',rule:'trend',days:5}));
