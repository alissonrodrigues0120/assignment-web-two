// Os IDs do schema são BigInt: o JSON nativo do Node não sabe serializá-los.
// Também tratamos o retorno do JSON.stringify(undefined), que é undefined.
export function jsonSafe<T>(dados: T): T {
  if (dados === undefined) return dados;
  return JSON.parse(
    JSON.stringify(dados, (_chave, valor) =>
      typeof valor === 'bigint' ? valor.toString() : valor
    )
  ) as T;
}
