// Limite de tentativas de senha (Design §17.3), usado pelo login e pela troca de
// senha. Contador em memória do processo, não em banco: reinicia se a função da
// Vercel reiniciar, o que reduz a proteção mas não a anula (o custo do bcrypt
// permanece).
const JANELA_BLOQUEIO_MS = 15 * 60 * 1000;
const MAX_TENTATIVAS = 5;

// No globalThis porque o build duplica este módulo entre a rota de login e as
// Server Actions: sem isso, cada uma teria a sua contagem.
const tentativasPorEmail = (globalThis.tentativasDeSenha ??= new Map());

export function normalizarEmail(email) {
  return email.trim().toLowerCase();
}

export function estaBloqueado(email) {
  const registro = tentativasPorEmail.get(email);
  if (!registro) return false;

  if (Date.now() - registro.primeiraFalhaEm > JANELA_BLOQUEIO_MS) {
    tentativasPorEmail.delete(email);
    return false;
  }

  return registro.contagem >= MAX_TENTATIVAS;
}

export function registrarFalha(email) {
  const agora = Date.now();
  const registro = tentativasPorEmail.get(email);

  if (!registro || agora - registro.primeiraFalhaEm > JANELA_BLOQUEIO_MS) {
    tentativasPorEmail.set(email, { contagem: 1, primeiraFalhaEm: agora });
    return;
  }

  registro.contagem += 1;
}

export function limparTentativas(email) {
  tentativasPorEmail.delete(email);
}
