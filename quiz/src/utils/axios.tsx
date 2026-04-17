import axios from "axios";

const baseURL = new URL("/", window.location.origin).toString();

export const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});