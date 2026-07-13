import axiosClient from './axiosClient';

export const createDepositRequest = (bagNumber, claimMethod) =>
  axiosClient.post('/deposit', { bagNumber, claimMethod });
