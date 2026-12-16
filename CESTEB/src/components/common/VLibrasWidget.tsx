import { useEffect } from "react";
import { ativarVLibras } from "./vlibras";

export default function VLibrasWidget() {
  useEffect(ativarVLibras, []);
  return null;
}
