import axiosClient from './axiosClient';

export const verifyTokenRequest = (token) => axiosClient.post('/verify/token', { token });
export const verifySlipRequest = (slipCode) => axiosClient.post('/verify/slip', { slipCode });

// Completion is authorized by re-presenting the actual credential (the QR
// token or the paper slip code), never by claimId — claimId is shown to
// visitors on the public claim page, so it must never be sufficient on its
// own to complete a claim. Pass exactly one of { token } or { slipCode }.
export const completeClaimRequest = ({ token, slipCode }) =>
  axiosClient.post('/claim/complete', token ? { token } : { slipCode });
