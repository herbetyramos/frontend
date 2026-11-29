"use client";

import { useEffect, useState } from "react";
import axios from "axios";

type Oferta = {
  id: string;
  tema: string;
};

export default function OfertaCursoPage() {
  const [ofertas, setOfertas] = useState<Oferta[]>([]);

  const carregar = async () => {
    const baseURL =
      process.env.NEXT_PUBLIC_API_URL || "/api";

    const resposta = await axios.get<Oferta[]>(
      `${baseURL.replace(/\/$/, "")}/ofertacursos`
    );

    setOfertas(resposta.data);
  };

  useEffect(() => {
    carregar();
  }, []);

  return (
    <div>
      <h1>Ofertas de Cursos</h1>
      {ofertas.map((o) => (
        <div key={o.id}>{o.tema}</div>
      ))}
    </div>
  );
}