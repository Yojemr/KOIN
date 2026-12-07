import assert from 'node:assert/strict';
import { test } from 'node:test';
import { amountToUnits, formatMoney, percentageOf, unitsToAmount } from '../src/shared/api/finance.service.js';

test('los importes se suman y se restan sin residuos decimales ni pérdida en cifras grandes', () => {
  const balance = amountToUnits('0.3') - amountToUnits('0.1') - amountToUnits('0.2');
  assert.equal(unitsToAmount(balance), '0');
  assert.equal(formatMoney(unitsToAmount(balance), 'USD'), formatMoney('0', 'USD'));
  assert.equal(unitsToAmount(amountToUnits('999999999999999.9999') + 1n), '1000000000000000');
  assert.equal(unitsToAmount(amountToUnits('-0.0001')), '-0.0001');
  assert.equal(percentageOf('79.9999', '100'), 79.99);
});

test('el promedio se redondea una sola vez a la precisión de la moneda', () => {
  assert.equal(formatMoney('0.0099', 'USD', 2), formatMoney('0', 'USD'));
  assert.equal(formatMoney('0.0100', 'USD', 2), formatMoney('0.01', 'USD'));
  assert.equal(formatMoney('-0.0100', 'USD', 2), formatMoney('-0.01', 'USD'));
});
