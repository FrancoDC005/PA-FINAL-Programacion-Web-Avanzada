import { validationResult } from "express-validator";

/**
 * Manejador central de validación.
 *
 * Las reglas de `express-validator` aplican:
 *  - `trim()`   elimina espacios al inicio y final.
 *  - `escape()`  escapa los caracteres HTML especiales (< > & " '),
 *    Neutralizando la inyección de scripts (XSS) en los datos
 *    que luego se guardan en la base de datos y se renderizan.
 */
export const validarCampos = (req, res, next) => {
  const resultado = validationResult(req);

  if (resultado.isEmpty()) return next();

  const errores = resultado.array().map((error) => ({
    campo: error.path,
    mensaje: error.msg,
  }));

  return res.status(422).json({
    error: "Datos inválidos",
    mensaje: "Revisa los campos marcados e inténtalo de nuevo.",
    errores,
  });
};
