import { useCallback, useEffect, useState } from "react";
import api from "./api.js";

// Ambil data saat halaman dibuka. Panggil reload() setelah data diubah.
export default function useApi(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setData(await api(path));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, reload };
}
