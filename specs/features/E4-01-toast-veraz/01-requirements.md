# E4-01 · Toast según visita y notificaciones (veraz) — Requisitos

> Issue: #76 · Asignada a Caro-it (03/12) · Rama: `fix/E4-01-toast-veraz`, **apilada sobre `feat/E1-03-visit-controls` (PR #96 de Miranda)** porque toca el mismo toast e `IncidentDetail`.
> Depende de: E2 (estados de entrega reales, en main), E3-01 (`GET /notifications`, en main), E1-03 (#96, en review)

## 1. Requisitos (issue #76)

| ID | Requisito |
| -- | --------- |
| R-01 | Visita Completada + todas las notificaciones `DELIVERED` → «Visita finalizada. Notificaciones enviadas.» |
| R-02 | Visita Completada + alguna `FAILED` → «Visita finalizada. Algunas notificaciones no se pudieron enviar.» |
| R-03 | Visita No completada → «Visita marcada como no completada. No se enviaron notificaciones.» |
| R-04 | Incidencia Cerrada → «Incidencia cerrada.» |
| R-05 | No se pueden consultar las notificaciones → mensaje neutro |
| R-06 | Tests de componente |

### Derivados

| ID | Requisito | Justificación |
| -- | --------- | ------------- |
| D-01 | Solo se avisa de **cambios** vistos en la página, nunca en la primera carga | Igual que el toast anterior: no avisar de algo que ya estaba así |
| D-02 | Unificar con el aviso local de «No completada» de E1-03 (#96) | Miranda lo dejó escrito en su spec («#76 lo unificará después»); si no, salen dos toasts |
| D-03 | Inquilina y técnica consultan `GET /notifications` con sus cabeceras | E3-01 permite a cualquier participante |

## 2. Preguntas de clarificación y decisiones

| # | Pregunta | Decisión |
| - | -------- | -------- |
| Q1 | ¿Qué decir si al completar los SMS siguen `QUEUED`/`SUBMITTED` (lo normal en los primeros segundos)? | «Visita finalizada. Las notificaciones se están enviando.» y se vuelve a consultar cada 2 s (máx. 5 veces) hasta que todas estén entregadas o alguna falle; el toast se actualiza |
| Q2 | Mensaje neutro | «Visita finalizada.» |
| Q3 | ¿Base de la rama? | Apilada sobre #96 para no pisar `IncidentDetail`/`VisitControls`; al mergear #96 se cambia la base del PR a `main` |
| Q4 | ¿Se quita el aviso local de `VisitControls`? | Sí: lo sustituye el toast unificado (D-02). Los errores de `VisitControls` se quedan como están |

Carolina, 03/12: «resuélvela», con las opciones propuestas.
