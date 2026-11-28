'use strict';

// Canonical public names for the pinned Twinleaf CardType enum's base ordinals.
// The enum is numeric in Twinleaf; consumers use these stable names. Special
// implementation-specific ordinals beyond this known base set stay numeric
// and are rejected by strict v5 validation rather than guessed.
const PINNED_CARD_TYPE_NAMES=Object.freeze([
  'Any','Grass','Fire','Water','Lightning','Psychic','Fighting',
  'Darkness','Metal','Colorless','Fairy','Dragon','None'
]);
const PINNED_CARD_TYPE_NAME_SET=new Set(PINNED_CARD_TYPE_NAMES);

function canonicalCardType(value){
  if(typeof value==='string')return value;
  return Number.isSafeInteger(value)&&value>=0&&value<PINNED_CARD_TYPE_NAMES.length
    ? PINNED_CARD_TYPE_NAMES[value] : value;
}

function isCanonicalCardTypeName(value){
  return typeof value==='string'&&PINNED_CARD_TYPE_NAME_SET.has(value);
}

module.exports={
  PINNED_CARD_TYPE_NAMES,
  canonicalCardType,
  isCanonicalCardTypeName
};
