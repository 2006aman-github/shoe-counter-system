import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Deliberately a plain axios instance, not the authenticated axiosClient:
// this page must work for a visitor with no staff session, no cookies,
// and no login of any kind — only the unguessable token in the URL.
export const getPublicClaimRequest = (token) => axios.get(`${API_URL}/public/claim/${token}`);
