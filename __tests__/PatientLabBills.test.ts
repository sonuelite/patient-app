import {getPatientLabBills} from '../src/network/api';
import {apiClient} from '../src/network/client';

jest.mock('../src/network/client', () => ({
  apiClient: {get: jest.fn()}, publicClient: {},
}));

beforeEach(() => jest.clearAllMocks());

test('loads bills for the selected patient with entity and cancellation support', async () => {
  const data = [{bill_id: 8, bill_no: 'DLB/2026/000008', net_amount: '1800.00', payment_mode: 'COD'}];
  jest.mocked(apiClient.get).mockResolvedValue({data: {success: true, count: 1, data}});
  const controller = new AbortController();
  await expect(getPatientLabBills(11, controller.signal)).resolves.toEqual(data);
  expect(apiClient.get).toHaveBeenCalledWith('/api/v1/patient/lab-bills', {
    params: {patient_id: 11}, headers: {'x-entity-id': '1'}, signal: controller.signal,
  });
});

test('accepts no bills and rejects unsuccessful or malformed responses', async () => {
  jest.mocked(apiClient.get).mockResolvedValueOnce({data: {success: true, data: []}});
  await expect(getPatientLabBills(11)).resolves.toEqual([]);
  jest.mocked(apiClient.get).mockResolvedValueOnce({data: {success: false, message: 'Patient not found'}});
  await expect(getPatientLabBills(11)).rejects.toThrow('Patient not found');
  jest.mocked(apiClient.get).mockResolvedValueOnce({data: {success: true, data: null}});
  await expect(getPatientLabBills(11)).rejects.toThrow('Unable to load bills');
});

test('propagates request failures so the screen can offer retry', async () => {
  jest.mocked(apiClient.get).mockRejectedValueOnce(new Error('Network Error'));
  await expect(getPatientLabBills(11)).rejects.toThrow('Network Error');
});
