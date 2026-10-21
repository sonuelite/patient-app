import {createDirectPatientLabOrder} from '../src/network/api';
import {apiClient} from '../src/network/client';

jest.mock('../src/network/client', () => ({apiClient: {post: jest.fn()}, publicClient: {}}));

const input = {
  patient_id: 11,
  laboratory_tests: [{test_id: 4}, {test_id: 5}],
  payment_mode: 'COD' as const,
  order_date: '2026-10-18',
};

beforeEach(() => jest.clearAllMocks());

test('creates the selected patient lab order with the required entity and payload', async () => {
  jest.mocked(apiClient.post).mockResolvedValue({data: {success: true, message: 'Created'}});
  await expect(createDirectPatientLabOrder(input)).resolves.toEqual({success: true, message: 'Created'});
  expect(apiClient.post).toHaveBeenCalledWith('/api/v1/patient/createDirectPatientLabOrder', input, {
    headers: {'x-entity-id': '1', 'Content-Type': 'application/json'},
  });
});

test('does not confirm an API-level failure', async () => {
  jest.mocked(apiClient.post).mockResolvedValue({data: {success: false, message: 'Test unavailable'}});
  await expect(createDirectPatientLabOrder(input)).rejects.toThrow('Test unavailable');
});

test('preserves network errors for the screen to display', async () => {
  jest.mocked(apiClient.post).mockRejectedValue(new Error('Network Error'));
  await expect(createDirectPatientLabOrder(input)).rejects.toThrow('Network Error');
});
