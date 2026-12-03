const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const crypto = require("crypto");
const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, "../frontend")));
const DB_FILE = path.join(__dirname, "db.json");
const tokensAdmin = new Set();
function readDB() {
  const fallback = { usuarios: [], pacientes: [], triagens: [], consultas: [], tv_chamada: null, tv_historico: [], altas: [], estoque: [] };
  if (!fs.existsSync(DB_FILE)) return fallback;
  const db = { ...fallback, ...JSON.parse(fs.readFileSync(DB_FILE, "utf8")) };
  for (const key of Object.keys(fallback)) if (db[key] == null) db[key] = fallback[key];
  return db;
}
function writeDB(db) { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
function somenteAdmin(req, res, next) {
  if (!tokensAdmin.has(req.get("x-token"))) return res.status(401).json({ erro: "Entre como administrador para acessar." });
  next();
}
app.post("/login", (req, res) => {
  const db = readDB();
  const user = db.usuarios.find(u => u.usuario === req.body.usuario && u.senha === req.body.senha);
  if (!user) return res.status(401).json({ erro: "Login inv\u00e1lido." });
  const resposta = { usuario: user.usuario, tipo: user.tipo };
  if (user.tipo === "admin") { resposta.token = crypto.randomUUID(); tokensAdmin.add(resposta.token); }
  res.json(resposta);
});
app.use("/usuarios", somenteAdmin);
app.get("/usuarios", (req, res) => res.json(readDB().usuarios.map(({ usuario, tipo, nome }) => ({ usuario, tipo, nome }))));
app.post("/usuarios", (req, res) => {
  const db = readDB(); const { usuario, senha, tipo, nome } = req.body;
  if (!usuario || !senha || !tipo) return res.status(400).json({ erro: "Preencha usu\u00e1rio, senha e setor." });
  if (db.usuarios.some(u => u.usuario.toLowerCase() === String(usuario).toLowerCase())) return res.status(400).json({ erro: "Usu\u00e1rio j\u00e1 existe." });
  db.usuarios.push({ usuario: String(usuario).trim(), senha: String(senha), tipo, nome: String(nome || "").trim() }); writeDB(db);
  res.json({ usuario: String(usuario).trim(), tipo, nome: String(nome || "").trim() });
});
app.delete("/usuarios/:login", (req, res) => {
  const db = readDB(); const login = decodeURIComponent(req.params.login);
  if (login.toLowerCase() === "admin") return res.status(400).json({ erro: "O administrador principal n\u00e3o pode ser removido." });
  const n = db.usuarios.length; db.usuarios = db.usuarios.filter(u => u.usuario !== login);
  if (n === db.usuarios.length) return res.status(404).json({ erro: "Usu\u00e1rio n\u00e3o encontrado." });
  writeDB(db); res.json({ sucesso: true });
});
app.post("/atendimento", (req, res) => {
  const db = readDB(); const paciente = { ...req.body, id: Date.now(), status: "triagem", createdAt: new Date() };
  db.pacientes.push(paciente); writeDB(db); res.json(paciente);
});
app.get("/pacientes", (req, res) => res.json(readDB().pacientes.map(p => ({ ...p, cpf: p.cpf ?? p.documento ?? "", tipo: p.tipo ?? p.tipoAtendimento ?? "" }))));
app.post("/triagem", (req, res) => {
  const db = readDB(); const temperatura = Number(req.body.temperatura ?? req.body.temp);
  let risco = req.body.risco;
  if (temperatura >= 39) risco = "vermelho"; else if (temperatura >= 38) risco = "amarelo"; else if (!risco) risco = "verde";
  const triagem = { id: Date.now(), nome: req.body.nome, sintoma: req.body.sintoma ?? req.body.sintomas, temperatura: Number.isFinite(temperatura) ? temperatura : null, alergia: req.body.alergia, observacao: req.body.observacao, risco, status: "aguardando_medico", createdAt: new Date() };
  db.triagens.push(triagem);
  const pacienteFila = db.pacientes.find(p => p.nome === triagem.nome && p.status === "triagem");
  if (pacienteFila) pacienteFila.status = "aguardando_medico";
  writeDB(db); res.json(triagem);
});
app.get("/triagens", (req, res) => res.json(readDB().triagens.map(t => ({ ...t, sintoma: t.sintoma ?? t.sintomas ?? "", temperatura: t.temperatura ?? t.temp ?? null, observacao: t.observacao ?? t.obs ?? "" }))));
app.post("/tv/chamar", (req, res) => {
  const db = readDB(); const chamada = { id: Date.now().toString(), localTipo: req.body.localTipo, localNumero: req.body.localNumero, paciente: req.body.paciente, hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) };
  db.tv_chamada = chamada; db.tv_historico.unshift(chamada); db.tv_historico = db.tv_historico.slice(0, 5); writeDB(db); res.json(chamada);
});
app.get("/tv/chamada", (req, res) => { const db = readDB(); res.json({ chamada: db.tv_chamada, historico: db.tv_historico }); });
app.get("/lista-medicacoes", (req, res) => res.json(["Dipirona", "Paracetamol", "Ibuprofeno", "Amoxicilina", "Azitromicina", "Loratadina", "Omeprazol", "Buscopan", "Dramin", "Soro fisiol\u00f3gico"]));
app.post("/consulta", (req, res) => { const db = readDB(); const c = { id: Date.now(), paciente: req.body.paciente, diagnostico: req.body.diagnostico, medicacao: req.body.medicacao, obs: req.body.obs, createdAt: new Date() }; db.consultas.push(c);
  const triagemAtendida = db.triagens.find(t => t.nome === c.paciente && (!t.status || t.status === "aguardando_medico"));
  if (triagemAtendida) triagemAtendida.status = "atendido";
  writeDB(db); res.json(c); });
app.get("/medicacoes", (req, res) => res.json(readDB().consultas));
app.post("/alta", (req, res) => { const db = readDB(); const alta = { id: Date.now(), ...req.body, createdAt: new Date() }; db.altas.push(alta); db.triagens.forEach(t => { if (t.nome === req.body.paciente) t.status = "alta"; }); writeDB(db); res.json(alta); });
app.get("/estoque", (req, res) => res.json(readDB().estoque));
app.post("/estoque", (req, res) => {
  const db = readDB(); const nome = String(req.body.nome || "").trim(); const quantidade = Number(req.body.quantidade);
  if (!nome || !Number.isInteger(quantidade) || quantidade < 0) return res.status(400).json({ erro: "Informe o nome e uma quantidade v\u00e1lida." });
  if (db.estoque.some(m => m.nome.toLowerCase() === nome.toLowerCase())) return res.status(400).json({ erro: "Medicamento j\u00e1 cadastrado; use Repor Estoque." });
  const item = { id: Date.now(), nome, quantidade, validade: req.body.validade || "", unidade: req.body.unidade || "unidades", categoria: req.body.categoria || "Geral", atualizadoEm: new Date() };
  db.estoque.push(item); writeDB(db); res.json({ ...item, mensagem: `${nome} cadastrado no estoque.` });
});
function reporItem(db, item, quantidade, validade) { if (!Number.isInteger(quantidade) || quantidade <= 0) return false; item.quantidade += quantidade; if (validade) item.validade = validade; item.atualizadoEm = new Date(); writeDB(db); return true; }
app.post("/estoque/repor", (req, res) => { const db = readDB(); const item = db.estoque.find(m => m.id === Number(req.body.id)); if (!item) return res.status(404).json({ erro: "Medicamento n\u00e3o encontrado." }); if (!reporItem(db, item, Number(req.body.quantidade), req.body.validade)) return res.status(400).json({ erro: "Informe uma quantidade maior que zero." }); res.json(item); });
app.patch("/estoque/:id", (req, res) => { const db = readDB(); const item = db.estoque.find(m => m.id === Number(req.params.id)); if (!item) return res.status(404).json({ erro: "Medicamento n\u00e3o encontrado." }); if (!reporItem(db, item, Number(req.body.quantidade), "")) return res.status(400).json({ erro: "Informe uma quantidade maior que zero." }); res.json({ medicamento: item }); });
app.delete("/estoque/:id", (req, res) => { const db = readDB(); const n = db.estoque.length; db.estoque = db.estoque.filter(m => m.id !== Number(req.params.id)); if (n === db.estoque.length) return res.status(404).json({ erro: "Medicamento n\u00e3o encontrado." }); writeDB(db); res.json({ sucesso: true }); });
module.exports = app;
if (require.main === module) { const PORT = process.env.PORT || 3000; app.listen(PORT, () => console.log(`Porta ${PORT}`)); }
