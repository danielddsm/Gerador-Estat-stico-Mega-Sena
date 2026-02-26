/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, useCallback } from 'react';

interface NumeroInfo {
  numero: number;
  freq: number;
}

interface JogoResult {
  numeros: number[];
  perfil: string;
}

export default function App() {
  const [frequencia, setFrequencia] = useState<Record<number, number>>({});
  const [totalConcursos, setTotalConcursos] = useState<number>(0);
  const [jogosGerados, setJogosGerados] = useState<JogoResult[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const carregarCSV = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/mega_sena.csv");
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.text();
      const linhas = data.trim().split("\n");

      let newFrequencia: Record<number, number> = {};
      let newTotalConcursos = 0;

      // Skip header row
      linhas.slice(1).forEach(linha => {
        newTotalConcursos++;
        const dezenas = linha.split(",").slice(2);
        dezenas.forEach(numStr => {
          const num = parseInt(numStr.trim());
          if (!isNaN(num)) {
            newFrequencia[num] = (newFrequencia[num] || 0) + 1;
          }
        });
      });
      setFrequencia(newFrequencia);
      setTotalConcursos(newTotalConcursos);
    } catch (e: any) {
      console.error("Erro ao carregar CSV:", e);
      setError("Falha ao carregar dados históricos: " + e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarCSV();
  }, [carregarCSV]);

  const classificarNumeros = useCallback((): NumeroInfo[] => {
    let numeros: NumeroInfo[] = [];
    for (let i = 1; i <= 60; i++) {
      numeros.push({
        numero: i,
        freq: frequencia[i] || 0
      });
    }
    numeros.sort((a, b) => b.freq - a.freq);
    return numeros;
  }, [frequencia]);

  const gerarJogo = useCallback((numerosClassificados: NumeroInfo[]): number[] => {
    let jogo = new Set<number>();

    while (jogo.size < 6) {
      let tipo = Math.random();

      if (tipo < 0.4) {
        // Mais sorteados
        let top = numerosClassificados.slice(0, 20);
        jogo.add(top[Math.floor(Math.random() * top.length)].numero);
      } else if (tipo < 0.7) {
        // Médios
        let mid = numerosClassificados.slice(20, 40);
        jogo.add(mid[Math.floor(Math.random() * mid.length)].numero);
      } else {
        // Quase nunca
        let low = numerosClassificados.slice(40, 60);
        jogo.add(low[Math.floor(Math.random() * low.length)].numero);
      }
    }

    return Array.from(jogo).sort((a, b) => a - b);
  }, []);

  const analisarPerfil = useCallback((jogo: number[]): string => {
    let somaFreq = 0;
    jogo.forEach(n => somaFreq += (frequencia[n] || 0));
    let media = somaFreq / 6;
    let percentual = ((media / totalConcursos) * 100).toFixed(2);
    return percentual;
  }, [frequencia, totalConcursos]);

  const gerarJogos = useCallback(() => {
    if (totalConcursos === 0) {
      setError("Dados históricos não carregados. Por favor, tente novamente.");
      return;
    }
    const classificados = classificarNumeros();
    const newJogos: JogoResult[] = [];
    for (let i = 0; i < 5; i++) {
      const jogo = gerarJogo(classificados);
      const perfil = analisarPerfil(jogo);
      newJogos.push({ numeros: jogo, perfil: perfil });
    }
    setJogosGerados(newJogos);
  }, [totalConcursos, classificarNumeros, gerarJogo, analisarPerfil]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#1e3c72] to-[#2a5298] text-white text-center">
      <header className="p-5 text-2xl font-bold">
        🎯 Gerador de Jogos da Mega-Sena - 2026
      </header>

      <button
        onClick={gerarJogos}
        className="bg-[#ffcc00] border-none px-8 py-4 text-lg rounded-lg cursor-pointer transition-all duration-300 hover:bg-[#ffaa00] hover:scale-105"
        disabled={loading || error !== null}
      >
        {loading ? 'Carregando Dados...' : 'START'}
      </button>

      {error && (
        <p className="text-red-400 mt-4 text-lg">{error}</p>
      )}

      <div className="flex flex-wrap justify-center mt-8">
        {jogosGerados.map((jogo, index) => {
          const colors = ['bg-blue-500', 'bg-green-500', 'bg-red-500', 'bg-purple-500', 'bg-yellow-500'];
          const bgColorClass = colors[index % colors.length];
          return (
            <div key={index} className={`${bgColorClass} text-white w-64 m-4 p-5 rounded-xl shadow-md`}>
              <div className="text-xl font-bold mb-2">{jogo.numeros.join(" - ")}</div>
              <div className="text-sm text-white text-opacity-80">Perfil estatístico: {jogo.perfil}%</div>
            </div>
          );
        })}
      </div>

      <footer className="mt-10 p-4 bg-gray-900 text-xs w-full">
        Criação: Web Designer Daniel Martins @026nTodos os direitos reservados
      </footer>
    </div>
  );
}
