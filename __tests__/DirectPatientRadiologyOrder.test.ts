import {createDirectPatientRadiologyOrder} from '../src/network/api';
import {apiClient} from '../src/network/client';

jest.mock('../src/network/client', () => ({
  apiClient: {post: jest.fn()}, publicClient: {},
}));

const input = {
  patient_id: 11,
  radiology_tests: [{test_id: 4}, {test_id: 5}],
  payment_mode: 'COD' as const,
  order_date: '2026-10-22',
};

test('submits the radiology order with the required entity and JSON headers', async () => {
  const result = {success: true, message: 'Order placed'};
  jest.mocked(apiClient.post).mockResolvedValueOnce({data: result});
  await expect(createDirectPatientRadiologyOrder(input)).resolves.toEqual(result);
  expect(apiClient.post).toHaveBeenCalledWith(
    '/api/v1/patient/createDirectPatientRadiologyOrder', input,
    {headers: {'x-entity-id': '1', 'Content-Type': 'application/json'}},
  );
});

test('rejects API failures and responses that do not confirm success', async () => {
  jest.mocked(apiClient.post).mockResolvedValueOnce({data: {success: false, message: 'Test unavailable'}});
  await expect(createDirectPatientRadiologyOrder(input)).rejects.toThrow('Test unavailable');
  jest.mocked(apiClient.post).mockResolvedValueOnce({data: {}});
  await expect(createDirectPatientRadiologyOrder(input)).rejects.toThrow('Unable to create radiology order');
});
