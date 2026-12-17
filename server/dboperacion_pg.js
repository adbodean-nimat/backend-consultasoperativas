// const Pool = require('pg').Pool
import pg from "pg";
import configpg from "./dbconfig_pg.js";
const { Pool } = pg;
export const pool = new Pool(configpg);

//Tabla
const getTablas = (request, response) => {
  pool.query("SELECT * FROM tablas ORDER BY id ASC", (error, results) => {
    if (error) {
      throw error;
    }
    response.status(200).json(results.rows);
  });
};

const getTablasById = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query("SELECT * FROM tablas WHERE id = $1", [id], (error, results) => {
    if (error) {
      throw error;
    }
    response.status(200).json(results.rows);
  });
};

const createTablas = (request, response) => {
  const { nombre_tablas, url_tablas, consultas_tablas } = request.body;

  pool.query(
    "INSERT INTO tablas (nombre_tablas, url_tablas, consultas_tablas) VALUES ($1, $2, $3) RETURNING *",
    [nombre_tablas, url_tablas, consultas_tablas],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const updateTablas = (request, response) => {
  const id = parseInt(request.params.id);
  const { nombre_tablas, url_tablas, consultas_tablas } = request.body;

  pool.query(
    "UPDATE tablas SET nombre_tablas = $1, url_tablas = $2, consultas_tablas = $3 WHERE id = $4",
    [nombre_tablas, url_tablas, consultas_tablas, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificar correctamente`);
    },
  );
};

const deleteTablas = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query("DELETE FROM tablas WHERE id = $1", [id], (error, results) => {
    if (error) {
      throw error;
    }
    response.status(200).send(`Eliminar correctamente`);
  });
};

//Tabla Lista de Precio Breve Uso Interno
const getListadePrecioBUI = (request, response) => {
  pool.query(
    "SELECT * FROM lista_de_precios_breve_uso_interno ORDER BY nro_orden_art ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getListadePrecioBUI2() {
  const response = await pool.query(
    "SELECT * FROM lista_de_precios_breve_uso_interno ORDER BY nro_orden_art ASC",
  );
  return response.rows;
}

const getListadePrecioBUIById = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM lista_de_precios_breve_uso_interno WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const createListadePrecioBUI = (request, response) => {
  const {
    arts_articulo_emp,
    arts_nombre,
    grupo_del_art,
    comentario,
    nro_orden_art,
  } = request.body;

  pool.query(
    "INSERT INTO lista_de_precios_breve_uso_interno (arts_articulo_emp, arts_nombre, grupo_del_art, comentario, nro_orden_art) VALUES ($1, $2, $3, $4, $5) RETURNING *",
    [arts_articulo_emp, arts_nombre, grupo_del_art, comentario, nro_orden_art],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const updateListadePrecioBUI = (request, response) => {
  const id = parseInt(request.params.id);
  const {
    arts_articulo_emp,
    arts_nombre,
    grupo_del_art,
    comentario,
    nro_orden_art,
  } = request.body;

  pool.query(
    "UPDATE lista_de_precios_breve_uso_interno SET arts_articulo_emp = $1, arts_nombre = $2, grupo_del_art = $3, comentario = $4, nro_orden_art = $5 WHERE id = $6",
    [
      arts_articulo_emp,
      arts_nombre,
      grupo_del_art,
      comentario,
      nro_orden_art,
      id,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificar correctamente`);
    },
  );
};

const deleteListadePrecioBUI = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM lista_de_precios_breve_uso_interno WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminar correctamente`);
    },
  );
};

// Tabla Movimiento de contenedores
const getMovContenedores = (request, response) => {
  pool.query(
    "SELECT * FROM movimientos_de_contenedores ORDER BY cod_cant_mov ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const getMovContenedoresById = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM movimientos_de_contenedores WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const createMovContenedores = (request, response) => {
  const { cod_cant_mov, nombre_movimiento, cant_mov_nro } = request.body;

  pool.query(
    "INSERT INTO movimientos_de_contenedores (cod_cant_mov, nombre_movimiento, cant_mov_nro) VALUES ($1, $2, $3) RETURNING *",
    [cod_cant_mov, nombre_movimiento, cant_mov_nro],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const updateMovContenedores = (request, response) => {
  const id = parseInt(request.params.id);
  const { cod_cant_mov, nombre_movimiento, cant_mov_nro } = request.body;

  pool.query(
    "UPDATE movimientos_de_contenedores SET cod_cant_mov = $1, nombre_movimiento = $2, cant_mov_nro = $3 WHERE id = $4",
    [cod_cant_mov, nombre_movimiento, cant_mov_nro, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificar correctamente`);
    },
  );
};

const deleteMovContenedores = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM movimientos_de_contenedores WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminar deposito correctamente`);
    },
  );
};

// Tabla Dimensiones_Contenedores
const getDimensionesCont = (request, response) => {
  pool.query(
    "SELECT * FROM dimensiones_contenedores ORDER BY clas4_clas5 ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const getDimensionesContById = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM dimensiones_contenedores WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const createDimensionesCont = (request, response) => {
  const {
    clas4_clas5,
    nombre,
    medidas_ancho,
    medidas_alto_puerta,
    medidas_alto_interior,
    medidas_largo,
  } = request.body;

  pool.query(
    "INSERT INTO dimensiones_contenedores (clas4_clas5, nombre, medidas_ancho, medidas_alto_puerta, medidas_alto_interior, medidas_largo) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
    [
      clas4_clas5,
      nombre,
      medidas_ancho,
      medidas_alto_puerta,
      medidas_alto_interior,
      medidas_largo,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const updateDimensionesCont = (request, response) => {
  const id = parseInt(request.params.id);
  const {
    clas4_clas5,
    nombre,
    medidas_ancho,
    medidas_alto_puerta,
    medidas_alto_interior,
    medidas_largo,
  } = request.body;

  pool.query(
    "UPDATE dimensiones_contenedores SET clas4_clas5 = $1, nombre = $2, medidas_ancho = $3, medidas_alto_puerta = $4, medidas_alto_interior = $5, medidas_largo = $6 WHERE id = $7",
    [
      clas4_clas5,
      nombre,
      medidas_ancho,
      medidas_alto_puerta,
      medidas_alto_interior,
      medidas_largo,
      id,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificar correctamente`);
    },
  );
};

const deleteDimensionesCont = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM dimensiones_contenedores WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminar correctamente`);
    },
  );
};

// Tabla NP_a_Considerar
const getNPaConsiderar = (request, response) => {
  pool.query(
    "SELECT * FROM np_a_considerar ORDER BY id ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getNPaConsiderar_2() {
  try {
    const response = await pool.query("SELECT * FROM np_a_considerar");
    return response.rows;
  } catch (error) {
    console.error("Error al obtener los datos de np_a_considerar:", error);
    throw error;
  }
}

const getNPaConsiderarByCod = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM np_a_considerar WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const createNP = (request, response) => {
  const { cod_comp, nomb_comp } = request.body;

  pool.query(
    "INSERT INTO np_a_considerar (cod_comp, nomb_comp) VALUES ($1, $2) RETURNING *",
    [cod_comp, nomb_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const updateNP = (request, response) => {
  const id = parseInt(request.params.id);
  const { cod_comp, nomb_comp } = request.body;

  pool.query(
    "UPDATE np_a_considerar SET cod_comp = $1, nomb_comp = $2 WHERE id = $3",
    [cod_comp, nomb_comp, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificar NP correctamente`);
    },
  );
};

const deleteNP = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM np_a_considerar WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminar NP correctamente`);
    },
  );
};

// Tabla Depos_A_No_Considerar
const getDeposANoConsiderar = (request, response) => {
  pool.query(
    "SELECT * FROM depos_a_no_considerar ORDER BY cod_depos ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getDeposANoConsiderar_2() {
  try {
    const response = await pool.query("SELECT * FROM depos_a_no_considerar");
    return response.rows;
  } catch (error) {
    console.error(
      "Error al obtener los datos de depos_a_no_considerar:",
      error,
    );
    throw error;
  }
}

const getDeposANoConsiderarByCod = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM depos_a_no_considerar WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const createDepos = (request, response) => {
  const { cod_depos, nombre_deposito } = request.body;

  pool.query(
    "INSERT INTO depos_a_no_considerar (cod_depos, nombre_deposito) VALUES ($1, $2) RETURNING *",
    [cod_depos, nombre_deposito],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Deposito agregar correctamente`);
    },
  );
};

const updateDepos = (request, response) => {
  const id = parseInt(request.params.id);
  const { cod_depos, nombre_deposito } = request.body;

  pool.query(
    "UPDATE depos_a_no_considerar SET cod_depos = $1, nombre_deposito = $2 WHERE id = $3",
    [cod_depos, nombre_deposito, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificar deposito correctamente`);
    },
  );
};

const deleteDepos = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM depos_a_no_considerar WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminar deposito correctamente`);
    },
  );
};

// Tabla Const. Seco Armado Config. 1
const getConstSecoArmadoConfig1 = (request, response) => {
  pool.query(
    "SELECT * FROM const_seco_armado_config_1 ORDER BY id ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getConstSecoArmadoConfig1_2() {
  const response = await pool.query(
    "SELECT * FROM const_seco_armado_config_1 ORDER BY id ASC",
  );
  return response.rows;
}

const getConstSecoArmadoConfig1ById = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM const_seco_armado_config_1 WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const createConstSecoArmadoConfig1 = (request, response) => {
  const { codptf, configcs, cant } = request.body;

  pool.query(
    "INSERT INTO public.const_seco_armado_config_1 (codptf, configcs, cant) VALUES ($1, $2, $3) RETURNING *",
    [codptf, configcs, cant],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const updateConstSecoArmadoConfig1 = (request, response) => {
  const id = parseInt(request.params.id);
  const { codptf, configcs, cant } = request.body;

  pool.query(
    "UPDATE const_seco_armado_config_1 SET codptf = $1, configcs = $2, cant = $3 WHERE id = $4",
    [codptf, configcs, cant, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const deleteConstSecoArmadoConfig1 = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.const_seco_armado_config_1 WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Const. Seco Armado Config. 2
const getConstSecoArmadoConfig2 = (request, response) => {
  pool.query(
    "SELECT * FROM public.const_seco_armado_config_2",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getConstSecoArmadoConfig2_2() {
  const response = await pool.query(
    "SELECT * FROM const_seco_armado_config_2 ORDER BY id ASC",
  );
  return response.rows;
}

const getConstSecoArmadoConfig2ByCod = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM public.const_seco_armado_config_2 WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const createConstSecoArmadoConfig2 = (request, response) => {
  const {
    cod_art,
    nombre_art_ptf,
    nombre_art_lp,
    uni_lp_x_cada_uni_ptf,
    uni,
    fracciona_uni_ptf,
    observacion,
  } = request.body;

  pool.query(
    "INSERT INTO public.const_seco_armado_config_2 (cod_art, nombre_art_ptf, nombre_art_lp, uni_lp_x_cada_uni_ptf, uni, fracciona_uni_ptf, observacion) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *",
    [
      cod_art,
      nombre_art_ptf,
      nombre_art_lp,
      uni_lp_x_cada_uni_ptf,
      uni,
      fracciona_uni_ptf,
      observacion,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const updateConstSecoArmadoConfig2 = (request, response) => {
  const id = parseInt(request.params.id);
  const {
    cod_art,
    nombre_art_ptf,
    nombre_art_lp,
    uni_lp_x_cada_uni_ptf,
    uni,
    fracciona_uni_ptf,
    observacion,
  } = request.body;

  pool.query(
    "UPDATE public.const_seco_armado_config_2 SET cod_art = $1, nombre_art_ptf = $2, nombre_art_lp = $3, uni_lp_x_cada_uni_ptf = $4, uni = $5, fracciona_uni_ptf = $6, observacion = $7 WHERE id = $8",
    [
      cod_art,
      nombre_art_ptf,
      nombre_art_lp,
      uni_lp_x_cada_uni_ptf,
      uni,
      fracciona_uni_ptf,
      observacion,
      id,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado`);
    },
  );
};

const deleteConstSecoArmadoConfig2 = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.const_seco_armado_config_2 WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Const. Seco Nombres Config.
const getConstSecoNombresConfig = (request, response) => {
  pool.query(
    "SELECT * FROM public.const_seco_nombres_configuraciones ORDER BY id ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getConstSecoNombresConfig_2() {
  const response = await pool.query(
    "SELECT * FROM const_seco_nombres_configuraciones ORDER BY id ASC",
  );
  return response.rows;
}

const getConstSecoNombresConfigByCod = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM public.const_seco_nombres_configuraciones WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const updateConstSecoNombresConfig = (request, response) => {
  const id = parseInt(request.params.id);
  const { cod_conf_cs, nombre_conf_cs } = request.body;

  pool.query(
    "UPDATE public.const_seco_nombres_configuraciones SET cod_conf_cs = $1, nombre_conf_cs = $2 WHERE id = $3",
    [cod_conf_cs, nombre_conf_cs, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createConstSecoNombresConfig = (request, response) => {
  const { cod_conf_cs, nombre_conf_cs } = request.body;

  pool.query(
    "INSERT INTO public.const_seco_nombres_configuraciones (cod_conf_cs, nombre_conf_cs) VALUES ($1, $2) RETURNING *",
    [cod_conf_cs, nombre_conf_cs],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteConstSecoNombresConfig = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.const_seco_nombres_configuraciones WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla SETS DE VENTAS
const getSetsVentas = (request, response) => {
  pool.query("SELECT * FROM public.sets_de_ventas", (error, results) => {
    if (error) {
      throw error;
    }
    response.status(200).json(results.rows);
  });
};

async function getSetsVentas_2() {
  const response = await pool.query(
    "SELECT * FROM public.sets_de_ventas ORDER BY id ASC",
  );
  return response.rows;
}

const getSetsVentasByCod = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM public.sets_de_ventas WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const updateSetsVentas = (request, response) => {
  const id = parseInt(request.params.id);
  const { nombre_set_art } = request.body;

  pool.query(
    "UPDATE public.sets_de_ventas SET nombre_set_art = $1 WHERE id = $2",
    [nombre_set_art, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createSetsVentas = (request, response) => {
  const { nombre_set_art } = request.body;

  pool.query(
    "INSERT INTO public.sets_de_ventas (nombre_set_art) VALUES ($1) RETURNING *",
    [nombre_set_art],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteSetsVentas = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.sets_de_ventas WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla FAMILIA DE ARTICULOS
const getFamiliaArt = (request, response) => {
  pool.query("SELECT * FROM public.familias_de_articulos", (error, results) => {
    if (error) {
      throw error;
    }
    response.status(200).json(results.rows);
  });
};

async function getFamiliaArt_2() {
  const response = await pool.query(
    "SELECT * FROM public.familias_de_articulos ORDER BY nro_orden_de_la_fami ASC",
  );
  return response.rows;
}

const getFamiliaArtById = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM public.familias_de_articulos WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const updateFamiliaArt = (request, response) => {
  const id = parseInt(request.params.id);
  const { nombre_fami_art, nro_orden_de_la_fami, set_ventas } = request.body;

  pool.query(
    "UPDATE public.familias_de_articulos SET id= $1, nombre_fami_art= $2, nro_orden_de_la_fami= $3, set_ventas = $4 WHERE id = $1;",
    [id, nombre_fami_art, nro_orden_de_la_fami, set_ventas],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createFamiliaArt = (request, response) => {
  const { nombre_fami_art, nro_orden_de_la_fami, set_ventas } = request.body;

  pool.query(
    "INSERT INTO public.familias_de_articulos (nombre_fami_art, nro_orden_de_la_fami, set_ventas) VALUES ($1, $2, $3)",
    [nombre_fami_art, nro_orden_de_la_fami, set_ventas],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteFamiliaArt = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.familias_de_articulos WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Vincular articulos a familia
const getVincularArtFamilia = (request, response) => {
  pool.query(
    "SELECT * FROM public.vincular_articulos_a_familia",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getVincularArtFamilia_2() {
  const response = await pool.query(
    "SELECT * FROM public.vincular_articulos_a_familia",
  );
  return response.rows;
}

const getVincularArtFamiliaByCod = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM public.vincular_articulos_a_familia WHERE cod = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const updateVincularArtFamilia = (request, response) => {
  const id = parseInt(request.params.id);
  const { cod_art, cod_familia, orden_art_familia, url_imagen } = request.body;

  pool.query(
    "UPDATE public.vincular_articulos_a_familia SET cod_art = $1 , cod_familia = $2 , orden_art_familia = $3, url_imagen = $4 WHERE cod = $5",
    [cod_art, cod_familia, orden_art_familia, url_imagen, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createVincularArtFamilia = (request, response) => {
  const { cod_art, cod_familia, orden_art_familia, url_imagen } = request.body;

  pool.query(
    "INSERT INTO public.vincular_articulos_a_familia (cod_art, cod_familia, orden_art_familia, url_imagen) VALUES ($1, $2, $3, $4) RETURNING *",
    [cod_art, cod_familia, orden_art_familia, url_imagen],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteVincularArtFamilia = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.vincular_articulos_a_familia WHERE cod = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Productos para Distribucion LD
const getProductosDistribucion = (request, response) => {
  pool.query(
    "SELECT * FROM public.productos_para_distribucion",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getProductosDistribucion_2() {
  const response = await pool.query(
    "SELECT * FROM public.productos_para_distribucion",
  );
  return response.rows;
}

const getProductosDistribucionByCod = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM public.productos_para_distribucion WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const updateProductosDistribucion = (request, response) => {
  const id = parseInt(request.params.id);
  const { Codigo_producto, Orden_producto, Cod_Familia_producto, Url_imagen } =
    request.body;

  pool.query(
    'UPDATE public.productos_para_distribucion SET id = $4, "Codigo_producto" = $1, "Orden_producto" = $2, "Cod_Familia_producto" = $3, "Url_imagen" = $5 WHERE id = $4',
    [Codigo_producto, Orden_producto, Cod_Familia_producto, id, Url_imagen],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createProductosDistribucion = (request, response) => {
  const { Codigo_producto, Orden_producto, Cod_Familia_producto, Url_imagen } =
    request.body;

  pool.query(
    'INSERT INTO public.productos_para_distribucion ("Codigo_producto", "Orden_producto", "Cod_Familia_producto", "Url_imagen") VALUES ($1, $2, $3, $4) RETURNING *',
    [Codigo_producto, Orden_producto, Cod_Familia_producto, Url_imagen],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteProductosDistribucion = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.productos_para_distribucion WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Rubros Ventas
const getRubrosVtas = (request, response) => {
  pool.query("SELECT * FROM public.rubros_ventas", (error, results) => {
    if (error) {
      throw error;
    }
    response.status(200).json(results.rows);
  });
};

async function getRubrosVtas_2() {
  try {
    const response = await pool.query("SELECT * FROM public.rubros_ventas");
    return response.rows;
  } catch (error) {
    console.error("Error al obtener los rubros de ventas:", error);
    throw error;
  }
}

const getRubrosVtasByCod = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM public.rubros_ventas WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const updateRubrosVtas = (request, response) => {
  const id = parseInt(request.params.id);
  const { rubros_id, rubros_nombres, orden_rubros } = request.body;

  pool.query(
    'UPDATE public.rubros_ventas SET "rubros_id" = $1, "rubros_nombres" = $2, "orden_rubros" = $3 WHERE id = $4',
    [rubros_id, rubros_nombres, orden_rubros, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createRubrosVtas = (request, response) => {
  const { rubros_id, rubros_nombres, orden_rubros } = request.body;

  pool.query(
    'INSERT INTO public.rubros_ventas ("rubros_id", "rubros_nombres", "orden_rubros") VALUES ($1, $2, $3)',
    [rubros_id, rubros_nombres, orden_rubros],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteRubrosVtas = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.rubros_ventas WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Familia Distribución {mejorado}
const getFamiliaDist = (request, response) => {
  pool.query(
    "SELECT * FROM public.familias_distribuciones",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getFamiliaDist_2() {
  const response = await pool.query(
    "SELECT * FROM public.familias_distribuciones",
  );
  return response.rows;
}

const updateFamiliaDist = (request, response) => {
  const id = parseInt(request.params.id);
  const { nombre_familia, orden_familia } = request.body;

  pool.query(
    'UPDATE public.familias_distribuciones SET "nombre_familia" = $1, "orden_familia" = $2 WHERE id = $3',
    [nombre_familia, orden_familia, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createFamiliaDist = (request, response) => {
  const { nombre_familia, orden_familia } = request.body;

  pool.query(
    'INSERT INTO public.familias_distribuciones ("nombre_familia", "orden_familia") VALUES ($1, $2)',
    [nombre_familia, orden_familia],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteFamiliaDist = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.familias_distribuciones WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Familia Articulos Distribución
const getFamArtDist = (request, response) => {
  pool.query(
    "SELECT * FROM public.familias_articulos_distribucion",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const getFamArtDistByCod = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM public.familias_articulos_distribucion WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const updateFamArtDist = (request, response) => {
  const id = parseInt(request.params.id);
  const {
    cod_familia_art,
    nombre_familia_art,
    nro_orden_familia,
    cod_set_art,
    nombre_set_art,
  } = request.body;

  pool.query(
    'UPDATE public.familias_articulos_distribucion SET "cod_familia_art" = $1, "nombre_familia_art" = $2, "nro_orden_familia" = $3, "cod_set_art" = $4, "nombre_set_art" = $5 WHERE id = $6',
    [
      cod_familia_art,
      nombre_familia_art,
      nro_orden_familia,
      cod_set_art,
      nombre_set_art,
      id,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createFamArtDist = (request, response) => {
  const {
    cod_familia_art,
    nombre_familia_art,
    nro_orden_familia,
    cod_set_art,
    nombre_set_art,
  } = request.body;

  pool.query(
    'INSERT INTO public.familias_articulos_distribucion ("cod_familia_art", "nombre_familia_art", "nro_orden_familia", "cod_set_art", "nombre_set_art") VALUES ($1, $2, $3, $4, $5)',
    [
      cod_familia_art,
      nombre_familia_art,
      nro_orden_familia,
      cod_set_art,
      nombre_set_art,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteFamArtDist = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.familias_articulos_distribucion WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Cartel Manual
const getCartelManual = (request, response) => {
  pool.query("SELECT * FROM public.cartel_manual", (error, results) => {
    if (error) {
      throw error;
    }
    response.status(200).json(results.rows);
  });
};

const getCartelManualbyId = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "SELECT * FROM public.cartel_manual WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const updateCartelManual = (request, response) => {
  const id = parseInt(request.params.id);
  const { titulo, subtitulo, precio, unimed, outlet } = request.body;

  pool.query(
    'UPDATE public.cartel_manual SET "titulo" = $1, "subtitulo" = $2, "precio" = $3, "unimed" = $4, "outlet" = $5 WHERE id = $6',
    [titulo, subtitulo, precio, unimed, outlet, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createCartelManual = (request, response) => {
  const { titulo, subtitulo, precio, unimed, outlet } = request.body;

  pool.query(
    'INSERT INTO public.cartel_manual ("titulo", "subtitulo", "precio", "unimed", "outlet") VALUES ($1, $2, $3, $4, $5)',
    [titulo, subtitulo, precio, unimed, outlet],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteCartelManual = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.cartel_manual WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Desposito no a considerar para stock fisico
const getDespositoNoAConsiderarParaStockFisico = (request, response) => {
  pool.query(
    "SELECT * FROM public.depos_a_no_considerar_para_stock_fisico ORDER BY id ASC ",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getDespositoNoAConsiderarParaStockFisico2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.depos_a_no_considerar_para_stock_fisico",
    );
    return response.rows;
  } catch (error) {
    console.error("Error de cargar deposito a no considerar para stock fisico");
    throw error;
  }
}

const updateDespositoNoAConsiderarParaStockFisico = (request, response) => {
  const id = parseInt(request.params.id);
  const { codigo_deposito, nombre_deposito } = request.body;

  pool.query(
    'UPDATE public.depos_a_no_considerar_para_stock_fisico SET "codigo_deposito" = $1, "nombre_deposito" = $2 WHERE id = $3',
    [codigo_deposito, nombre_deposito, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createDespositoNoAConsiderarParaStockFisico = (request, response) => {
  const { codigo_deposito, nombre_deposito } = request.body;

  pool.query(
    'INSERT INTO public.depos_a_no_considerar_para_stock_fisico ("codigo_deposito", "nombre_deposito") VALUES ($1, $2)',
    [codigo_deposito, nombre_deposito],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteDespositoNoAConsiderarParaStockFisico = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.depos_a_no_considerar_para_stock_fisico WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Categorias Web
const getCategoriasWeb = (request, response) => {
  pool.query("SELECT * FROM public.categorias", (error, results) => {
    if (error) {
      throw error;
    }
    response.status(200).json(results.rows);
  });
};

const getCategoriasWeb2 = async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT * FROM public.categorias");
    return rows;
  } catch (err) {
    console.error("Error fetching categorias:", err);
    throw err;
  }
};

const updateCategoriasWeb = (request, response) => {
  const id = parseInt(request.params.id);
  const { id_categorias, nombre_categorias } = request.body;

  pool.query(
    'UPDATE public.categorias SET id = $3,  "id_categorias" = $1, "nombre_categorias" = $2 WHERE id = $3',
    [id_categorias, nombre_categorias, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createCategoriasWeb = (request, response) => {
  const { id_categorias, nombre_categorias } = request.body;

  pool.query(
    'INSERT INTO public.categorias ("id_categorias", "nombre_categorias") VALUES ($1, $2)',
    [id_categorias, nombre_categorias],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteCategoriasWeb = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.categorias WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Articulos Web
const getArticulosWeb = (request, response) => {
  pool.query(
    "SELECT * FROM public.articulos ORDER BY id DESC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const getArticulosWeb2 = async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT * FROM public.articulos");
    return rows;
  } catch (err) {
    console.error("Error fetching articulos:", err);
    throw err;
  }
};

const updateArticulosWeb = (request, response) => {
  const id = parseInt(request.params.id);
  const {
    publicado,
    codigo_art,
    nombre_art,
    orden_art,
    marcar_nuevo,
    mostrar_inicio,
    outlet,
    copete,
    descripcion,
    bloq_vtas,
    min_para_web,
    stock,
    categorias1,
    categorias2,
    categorias3,
    categorias4,
  } = request.body;

  pool.query(
    "UPDATE public.articulos SET id=$17, publicado=$1, codigo_art=$2, nombre_art=$3, orden_art=$4, marcar_nuevo=$5, mostrar_inicio=$6, outlet=$7, copete=$8, descripcion=$9, bloq_vtas=$10, min_para_web=$11, stock=$12, categorias1=$13, categorias2=$14, categorias3=$15, categorias4=$16 WHERE id=$17",
    [
      publicado,
      codigo_art,
      nombre_art,
      orden_art,
      marcar_nuevo,
      mostrar_inicio,
      outlet,
      copete,
      descripcion,
      bloq_vtas,
      min_para_web,
      stock,
      categorias1,
      categorias2,
      categorias3,
      categorias4,
      id,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createArticulosWeb = (request, response) => {
  const {
    publicado,
    codigo_art,
    nombre_art,
    orden_art,
    marcar_nuevo,
    mostrar_inicio,
    outlet,
    copete,
    descripcion,
    bloq_vtas,
    min_para_web,
    stock,
    categorias1,
    categorias2,
    categorias3,
    categorias4,
  } = request.body;

  pool.query(
    "INSERT INTO public.articulos (publicado, codigo_art, nombre_art, orden_art, marcar_nuevo, mostrar_inicio, outlet, copete, descripcion, bloq_vtas, min_para_web, stock, categorias1, categorias2, categorias3, categorias4) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)",
    [
      publicado,
      codigo_art,
      nombre_art,
      orden_art,
      marcar_nuevo,
      mostrar_inicio,
      outlet,
      copete,
      descripcion,
      bloq_vtas,
      min_para_web,
      stock,
      categorias1,
      categorias2,
      categorias3,
      categorias4,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteArticulosWeb = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.articulos WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Actualización Web
const getActualizacionWeb = (request, response) => {
  pool.query("SELECT * FROM public.actualizacion_web", (error, results) => {
    if (error) {
      throw error;
    }
    response.status(200).json(results.rows);
  });
};

async function getActualizacionWeb2() {
  try {
    const response = await pool.query("SELECT * FROM public.actualizacion_web");
    return response.rows;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

const UpdateActualizacionWebNow = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "UPDATE public.actualizacion_web SET actualizacion_fecha = now() WHERE id = $1;",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

async function UpdateActualizacionWebNow2(id) {
  try {
    const idem = parseInt(id);
    await pool.query(
      "UPDATE public.actualizacion_web SET actualizacion_fecha = now() WHERE id = $1;",
      [idem],
    );
  } catch (error) {
    console.error("Error:", error);
    throw error;
  }
}

const UpdateActualizacionWebCron = (request, response) => {
  const id = parseInt(request.params.id);
  const {
    actualizacion_automatica,
    actualizacion_cron_lunesaviernes,
    actualizacion_cron_sabados,
    actualizacion_automatica_productos_nuevos,
    actualizacion_cron_productos_nuevos,
  } = request.body;

  pool.query(
    "UPDATE public.actualizacion_web SET id = $1, actualizacion_automatica = $2, actualizacion_cron_lunesaviernes = $3, actualizacion_cron_sabados = $4, actualizacion_automatica_productos_nuevos = $5, actualizacion_cron_productos_nuevos = $6 WHERE id = $1;",
    [
      id,
      actualizacion_automatica,
      actualizacion_cron_lunesaviernes,
      actualizacion_cron_sabados,
      actualizacion_automatica_productos_nuevos,
      actualizacion_cron_productos_nuevos,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const UpdateActualizacionWebChecked = (boolean) => {
  const id = 1;
  const actualizacion_automatica = boolean;

  pool.query(
    "UPDATE public.actualizacion_web SET id = $1, actualizacion_automatica = $2 WHERE id = $1;",
    [id, actualizacion_automatica],
    (error, results) => {
      if (error) {
        throw error;
      }
      //response.status(200).send(`Modificado correctamente`)
    },
  );
};

const UpdateActualizacionWeb = (request, response) => {
  const id = parseInt(request.params.id);
  const {
    actualizacion_automatica,
    actualizacion_cron_lunesaviernes,
    actualizacion_cron_sabados,
  } = request.body;

  pool.query(
    "UPDATE public.actualizacion_web SET id = $1, actualizacion_automatica = $2, actualizacion_fecha = now(), actualizacion_cron_lunesaviernes = $3, actualizacion_cron_sabados = $4 WHERE id = $1;",
    [
      id,
      actualizacion_automatica,
      actualizacion_cron_lunesaviernes,
      actualizacion_cron_sabados,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const CreateActualizacionWeb = (request, response) => {
  const { actualizacion_automatica } = request.body;

  pool.query(
    "INSERT INTO public.actualizacion_web(actualizacion_automatica) VALUES ($1);",
    [actualizacion_automatica],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteActualizacionWeb = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.actualizacion_web WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Comprobantes a Omitir
const getComprobantesAOmitir = (request, response) => {
  pool.query(
    "SELECT * FROM public.comprobantes_a_omitir ",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getComprobantesAOmitir2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.comprobantes_a_omitir",
    );
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Comprobantes a omitir");
    throw error;
  }
}

const updateComprobantesAOmitir = (request, response) => {
  const id = parseInt(request.params.id);
  const { cod_comprobante, nombre_comprobante } = request.body;

  pool.query(
    'UPDATE public.comprobantes_a_omitir SET "cod_comprobante" = $1, "nombre_comprobante" = $2 WHERE id = $3',
    [cod_comprobante, nombre_comprobante, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createComprobantesAOmitir = (request, response) => {
  const { cod_comprobante, nombre_comprobante } = request.body;

  pool.query(
    'INSERT INTO public.comprobantes_a_omitir("cod_comprobante", "nombre_comprobante") VALUES ($1, $2)',
    [cod_comprobante, nombre_comprobante],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteComprobantesAOmitir = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.comprobantes_a_omitir WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Remitos de Ventas
const getRemitosVtas = (request, response) => {
  pool.query("SELECT * FROM public.remitos_de_ventas ", (error, results) => {
    if (error) {
      throw error;
    }
    response.status(200).json(results.rows);
  });
};

async function getRemitosVtas2() {
  try {
    const response = await pool.query("SELECT * FROM public.remitos_de_ventas");
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Remitos p/ Ventas");
    throw error;
  }
}

const updateRemitosVtas = (request, response) => {
  const id = parseInt(request.params.id);
  const { cod_comprobante, nombre_comprobante } = request.body;

  pool.query(
    'UPDATE public.remitos_de_ventas SET "cod_comprobante" = $1, "nombre_comprobante" = $2 WHERE id = $3',
    [cod_comprobante, nombre_comprobante, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createRemitosVtas = (request, response) => {
  const { cod_comprobante, nombre_comprobante } = request.body;

  pool.query(
    'INSERT INTO public.remitos_de_ventas("cod_comprobante", "nombre_comprobante") VALUES ($1, $2)',
    [cod_comprobante, nombre_comprobante],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteRemitosVtas = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.remitos_de_ventas WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla Cales Cementos Plasticor
const getCalesCementosPlasticor = (request, response) => {
  pool.query(
    "SELECT * FROM public.cales_cementos_plasticor ",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getCalesCementosPlasticor2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.cales_cementos_plasticor",
    );
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Cales, Cementos y Plasticor");
    throw error;
  }
}

const updateCalesCementosPlasticor = (request, response) => {
  const id = parseInt(request.params.id);
  const { cod_articulos, nombre_articulos } = request.body;

  pool.query(
    'UPDATE public.cales_cementos_plasticor SET "cod_articulos" = $1, "nombre_articulos" = $2 WHERE id = $3',
    [cod_articulos, nombre_articulos, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createCalesCementosPlasticor = (request, response) => {
  const { cod_articulos, nombre_articulos } = request.body;

  pool.query(
    'INSERT INTO public.cales_cementos_plasticor("cod_articulos", "nombre_articulos") VALUES ($1, $2)',
    [cod_articulos, nombre_articulos],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteCalesCementosPlasticor = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.cales_cementos_plasticor WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Filtro Clientes Cta Cte Plataforma
const getClientesCtaCte = (request, response) => {
  pool.query(
    "SELECT * FROM public.filtro_clientes_plataforma",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getClientesCtaCte2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.filtro_clientes_plataforma",
    );
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Clientes Cta Cte");
    throw error;
  }
}

const updateClientesCtaCte = (request, response) => {
  const id = parseInt(request.params.id);
  const { tipo_de_cliente, perfil_crediticio } = request.body;

  pool.query(
    'UPDATE public.filtro_clientes_plataforma SET "tipo_de_cliente" = $1::json , "perfil_crediticio" = $2::json WHERE id = $3',
    [tipo_de_cliente, perfil_crediticio, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createClientesCtaCte = (request, response) => {
  const { tipo_de_cliente, perfil_crediticio } = request.body;

  pool.query(
    'INSERT INTO public.filtro_clientes_plataforma("tipo_de_cliente", "perfil_crediticio") VALUES ($1, $2)',
    [tipo_de_cliente, perfil_crediticio],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteClientesCtaCte = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.filtro_clientes_plataforma WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Informes Acindar - Clasif. Clientes
const getAcindarClasifClientes = (request, response) => {
  pool.query(
    "SELECT * FROM public.acindar_clasif_clientes",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getAcindarClasifClientes2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.acindar_clasif_clientes",
    );
    return response.rows;
  } catch (error) {
    console.error("Error al obtener los clasif clientes:", error);
    throw error;
  }
}

const createClasifClientes = (request, response) => {
  const {
    clasif_1_ptf,
    segmento_cliente_acindar,
    descrip_segmento,
    observacion,
  } = request.body;

  pool.query(
    "INSERT INTO public.acindar_clasif_clientes(clasif_1_ptf, segmento_cliente_acindar, descrip_segmento, observacion) VALUES ($1, $2, $3, $4);",
    [clasif_1_ptf, segmento_cliente_acindar, descrip_segmento, observacion],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const updateClasifClientes = (request, response) => {
  const id = parseInt(request.params.id);
  const {
    clasif_1_ptf,
    segmento_cliente_acindar,
    descrip_segmento,
    observacion,
  } = request.body;

  pool.query(
    "UPDATE public.acindar_clasif_clientes SET id= $5, clasif_1_ptf= $1, segmento_cliente_acindar= $2, descrip_segmento= $3, observacion= $4 WHERE id = $5",
    [clasif_1_ptf, segmento_cliente_acindar, descrip_segmento, observacion, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const deleteClasifClientes = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.acindar_clasif_clientes WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Informes Acindar - Comprobantes
const getAcindarComprobantes = (request, response) => {
  pool.query("SELECT * FROM public.acindar_comprobantes", (error, results) => {
    if (error) {
      throw error;
    }
    response.status(200).json(results.rows);
  });
};

async function getAcindarComprobantes2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.acindar_comprobantes",
    );
    return response.rows;
  } catch (error) {
    console.error("Error al obtener los comprobantes:", error);
    throw error;
  }
}

const createAcindarComprobantes = (request, response) => {
  const {
    comprobante_ptf,
    tipo_de_transaccion,
    comprobante_acindar,
    tipo_doc_legal,
  } = request.body;

  pool.query(
    "INSERT INTO public.acindar_comprobantes(comprobante_ptf, tipo_de_transaccion, comprobante_acindar, tipo_doc_legal) VALUES ($1, $2, $3, $4);",
    [comprobante_ptf, tipo_de_transaccion, comprobante_acindar, tipo_doc_legal],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const updateAcindarComprobantes = (request, response) => {
  const id = parseInt(request.params.id);
  const {
    comprobante_ptf,
    tipo_de_transaccion,
    comprobante_acindar,
    tipo_doc_legal,
  } = request.body;

  pool.query(
    "UPDATE public.acindar_comprobantes	SET id= $5, comprobante_ptf= $1, tipo_de_transaccion= $2, comprobante_acindar= $3 , tipo_doc_legal= $4 WHERE id= $5",
    [
      comprobante_ptf,
      tipo_de_transaccion,
      comprobante_acindar,
      tipo_doc_legal,
      id,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const deleteAcindarComprobantes = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.acindar_comprobantes WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Informes Acindar - Equival. Cod. y Factor Cant.
const getAcindarEquivalCodFactorCant = (request, response) => {
  pool.query(
    "SELECT * FROM public.acindar_equivalcod_factorcant",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getAcindarEquivalCodFactorCant2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.acindar_equivalcod_factorcant",
    );
    return response.rows;
  } catch (error) {
    console.error("Error al obtener los equivalentes:", error);
    throw error;
  }
}

const createAcindarEquivalCodFactorCant = (request, response) => {
  const { codigo_ptf, codigo_acindar, factor_cant } = request.body;

  pool.query(
    "INSERT INTO public.acindar_equivalcod_factorcant(codigo_ptf, codigo_acindar, factor_cant) VALUES ($1, $2, $3);",
    [codigo_ptf, codigo_acindar, factor_cant],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const updateAcindarEquivalCodFactorCant = (request, response) => {
  const id = parseInt(request.params.id);
  const { codigo_ptf, codigo_acindar, factor_cant } = request.body;

  pool.query(
    "UPDATE public.acindar_equivalcod_factorcant SET id= $4, codigo_ptf= $1, codigo_acindar= $2, factor_cant= $3 WHERE id= $4",
    [codigo_ptf, codigo_acindar, factor_cant, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const deleteAcindarEquivalCodFactorCant = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.acindar_equivalcod_factorcant WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Filtro Acindar Plataforma
const getFiltroAcindarPTF = (request, response) => {
  pool.query(
    "SELECT * FROM public.acindar_filtro_plataforma",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getFiltroAcindarPTF2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.acindar_filtro_plataforma",
    );
    return response.rows;
  } catch (error) {
    console.error("Error al obtener los filtros:", error);
    throw error;
  }
}

const updateFiltroAcindarPTF = (request, response) => {
  const id = parseInt(request.params.id);
  const { clasif6_inc, clasif5_exc } = request.body;

  pool.query(
    'UPDATE public.acindar_filtro_plataforma SET "clasif6_inc" = $1::json , "clasif5_exc" = $2::json WHERE id = $3',
    [clasif6_inc, clasif5_exc, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createFiltroAcindarPTF = (request, response) => {
  const { clasif6_inc, clasif5_exc } = request.body;

  pool.query(
    'INSERT INTO public.acindar_filtro_plataforma("clasif6_inc", "clasif5_exc") VALUES ($1, $2)',
    [clasif6_inc, clasif5_exc],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteFiltroAcindarPTF = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.acindar_filtro_plataforma WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Arts Claisf. 5 Al consultar
const getArtsClasif5AlConsultar = (request, response) => {
  pool.query(
    "SELECT * FROM public.clasif_arts_5_al_consultar",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getArtsClasif5AlConsultar2() {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM public.clasif_arts_5_al_consultar",
    );
    return rows;
  } catch (error) {
    console.error(
      "Error al obtener los datos de clasif_arts_5_al_consultar:",
      error,
    );
    throw error;
  }
}

const updateArtsClasif5AlConsultar = (request, response) => {
  const id = parseInt(request.params.id);
  const { arts_clasif_5, descripcion, whatsapp } = request.body;

  pool.query(
    "UPDATE public.clasif_arts_5_al_consultar SET arts_clasif_5 = $1::jsonb[] , descripcion = $2, whatsapp = $3 WHERE id = $4",
    [arts_clasif_5, descripcion, whatsapp, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createArtsClasif5AlConsultar = (request, response) => {
  const { arts_clasif_5, descripcion, whatsapp } = request.body;

  pool.query(
    "INSERT INTO public.clasif_arts_5_al_consultar(arts_clasif_5, descripcion, whatsapp) VALUES ($1, $2, $3)",
    [arts_clasif_5, descripcion, whatsapp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteArtsClasif5AlConsultar = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.clasif_arts_5_al_consultar WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Arts Clasif. 5 Stock Manual - WEB
const getArtsClasif5StockManual = (request, response) => {
  pool.query(
    "SELECT * FROM public.clasif_arts_5_stock_manual",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function getArtsClasif5StockManual2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.clasif_arts_5_stock_manual",
    );
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Arts. Clasif. 5 Stock Mnanaul");
    throw error;
  }
}

const updateArtsClasif5StockManual = (request, response) => {
  const id = parseInt(request.params.id);
  const { arts_clasif_5, stock_manual } = request.body;

  pool.query(
    "UPDATE public.clasif_arts_5_stock_manual SET arts_clasif_5 = $1::jsonb[] , stock_manual = $2 WHERE id = $3",
    [arts_clasif_5, stock_manual, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const createArtsClasif5StockManual = (request, response) => {
  const { arts_clasif_5, stock_manual } = request.body;

  pool.query(
    "INSERT INTO public.clasif_arts_5_stock_manual(arts_clasif_5, stock_manual) VALUES ($1, $2)",
    [arts_clasif_5, stock_manual],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const deleteArtsClasif5StockManual = (request, response) => {
  const id = parseInt(request.params.id);

  pool.query(
    "DELETE FROM public.clasif_arts_5_stock_manual WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gdc_modosdestockminimo = (request, response) => {
  pool.query(
    "SELECT * FROM public.gdc_modosdestockminimo",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gdc_modosdestockminimo2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.gdc_modosdestockminimo",
    );
    return response.rows;
  } catch (error) {
    console.log("Error de cargar Modos de Stock Minimo");
    throw error;
  }
}

const gdc_modosdestockminimocreate = (request, response) => {
  const { Cod_modo_stock, Nombre_modo_stock } = request.body;

  pool.query(
    'INSERT INTO public.gdc_modosdestockminimo("Cod_modo_stock", "Nombre_modo_stock") VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET "Cod_modo_stock" = $1, "Nombre_modo_stock" = $2;',
    [Cod_modo_stock, Nombre_modo_stock],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const gdc_modosdestockminimoupdate = (request, response) => {
  const id = parseInt(request.params.id);
  const { Cod_modo_stock, Nombre_modo_stock } = request.body;

  pool.query(
    'UPDATE public.gdc_modosdestockminimo SET "Cod_modo_stock"= $1, "Nombre_modo_stock"= $2 WHERE id = $3;',
    [Cod_modo_stock, Nombre_modo_stock, id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdc_modosdestockminimodelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM public.gdc_modosdestockminimo WHERE id = $1;",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gdc_clasif8artquesecompran = (request, response) => {
  pool.query(
    "SELECT * FROM public.gdc_clasif8artquesecompran",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gdc_clasif8artquesecompran2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.gdc_clasif8artquesecompran",
    );
    return response.rows;
  } catch (error) {
    consoler.error("Error de cargar Clasif. 8");
    throw error;
  }
}

const gdc_clasif8artquesecompranUpdate = (request, response) => {
  const { id, Cod_clasif8, Nombre_clasif8, Observacion } = request.body;

  pool.query(
    'INSERT INTO public.gdc_clasif8artquesecompran(id, "Cod_clasif8", "Nombre_clasif8", "Observacion") VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO UPDATE SET "Cod_clasif8" = $2, "Nombre_clasif8" = $3, "Observacion" = $4;',
    [id, Cod_clasif8, Nombre_clasif8, Observacion],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdc_clasif8artquesecompranDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM public.gdc_clasif8artquesecompran WHERE id = $1;",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gdc_deposanoconsiderarparastock = (request, response) => {
  pool.query(
    "SELECT * FROM public.gdc_deposanoconsiderarparastock",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gdc_deposanoconsiderarparastock2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.gdc_deposanoconsiderarparastock",
    );
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Depos. a no considerar para Stock");
  }
}

const gdc_deposanoconsiderarparastockUpdate = (request, response) => {
  const { id, Cod_Depos, Nombre_Depos } = request.body;

  pool.query(
    'INSERT INTO public.gdc_deposanoconsiderarparastock(id, "Cod_Depos", "Nombre_Depos") VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET "Cod_Depos" = $2, "Nombre_Depos" = $3;',
    [id, Cod_Depos, Nombre_Depos],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdc_deposanoconsiderarparastockDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM public.gdc_deposanoconsiderarparastock WHERE id = $1;",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gdc_npstockcompromvtasespecialespendentregaaclientes = (
  request,
  response,
) => {
  pool.query(
    'SELECT * FROM public."gdc_npstockcomprom-vtasespeciales-pendentregaaclientes"',
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gdc_npstockcompromvtasespecialespendentregaaclientes2() {
  try {
    const response = await pool.query(
      'SELECT * FROM public."gdc_npstockcomprom-vtasespeciales-pendentregaaclientes"',
    );
    return response.rows;
  } catch (error) {
    console.log(
      "Error de cargar NP Stock Comprom. Vtas Esp. Pend. Entr Clientes",
    );
    throw error;
  }
}

const gdc_npstockcompromvtasespecialespendentregaaclientesUpdate = (
  request,
  response,
) => {
  const { id, Cod_NP, Nombre_NP } = request.body;

  pool.query(
    'INSERT INTO public."gdc_npstockcomprom-vtasespeciales-pendentregaaclientes"(id, "Cod_NP", "Nombre_NP") VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET "Cod_NP" = $2, "Nombre_NP" = $3;',
    [id, Cod_NP, Nombre_NP],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdc_npstockcompromvtasespecialespendentregaaclientesDelete = (
  request,
  response,
) => {
  const id = parseInt(request.params.id);
  pool.query(
    'DELETE FROM public."gdc_npstockcomprom-vtasespeciales-pendentregaaclientes"	WHERE id = $1;',
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gdc_chapastiposqueladefinen = (request, response) => {
  pool.query(
    "SELECT * FROM public.gdc_chapastiposqueladefinen",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gdc_chapastiposqueladefinen2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.gdc_chapastiposqueladefinen",
    );
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Chapas Tipos que la definen");
    throw error;
  }
}

const gdc_chapastiposqueladefinenUpdate = (request, response) => {
  const { id, Cod_tipo, Nombre_tipo } = request.body;

  pool.query(
    'INSERT INTO public.gdc_chapastiposqueladefinen(id, "Cod_tipo", "Nombre_tipo") VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET "Cod_tipo" = $2, "Nombre_tipo" = $3;',
    [id, Cod_tipo, Nombre_tipo],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdc_chapastiposqueladefinenDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM public.gdc_chapastiposqueladefinen	WHERE id = $1;",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gdc_remitosdeventas = (request, response) => {
  pool.query("SELECT * FROM public.gdc_remitosdeventas", (error, results) => {
    if (error) {
      throw error;
    }
    response.status(200).json(results.rows);
  });
};

async function gdc_remitosdeventas2() {
  try {
    const response = await pool.query(
      "SELECT * FROM public.gdc_remitosdeventas",
    );
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Remitos de Ventas");
    throw error;
  }
}

const gdc_remitosdeventasUpdate = (request, response) => {
  const { id, Cod_Comp, Nombre_Comp } = request.body;

  pool.query(
    'INSERT INTO public.gdc_remitosdeventas(id, "Cod_Comp", "Nombre_Comp") VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET "Cod_Comp" = $2, "Nombre_Comp" = $3;',
    [id, Cod_Comp, Nombre_Comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdc_remitosdeventasDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM public.gdc_remitosdeventas WHERE id = $1;",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla GDD - Gestion de Distribucion Clientes

const gdd_clientes_distribuciones = (request, response) => {
  pool.query(
    "SELECT * FROM public.gdd_clientes_distribuciones",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const gdd_clientes_distribucionesCreate = (request, response) => {
  const {
    cod_cliente,
    nombre_cliente,
    perfilcomercial_cliente,
    domicilio_cliente,
    zonas_distribucion_cliente,
    nro_whatsapp_cliente,
    rubros_ventas,
    habilitado,
    localidad_cliente,
    provincia_cliente,
    nombre_zonas_distribucion_cliente,
    contacto,
  } = request.body;
  pool.query(
    "INSERT INTO public.gdd_clientes_distribuciones(cod_cliente, nombre_cliente, perfilcomercial_cliente, domicilio_cliente, zonas_distribucion_cliente, nro_whatsapp_cliente, rubros_ventas, habilitado, localidad_cliente, provincia_cliente, nombre_zonas_distribucion_cliente, contacto) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12);",
    [
      cod_cliente,
      nombre_cliente,
      perfilcomercial_cliente,
      domicilio_cliente,
      zonas_distribucion_cliente,
      nro_whatsapp_cliente,
      rubros_ventas,
      habilitado,
      localidad_cliente,
      provincia_cliente,
      nombre_zonas_distribucion_cliente,
      contacto,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const gdd_clientes_distribucionesUpdate = (request, response) => {
  const {
    id,
    cod_cliente,
    nombre_cliente,
    perfilcomercial_cliente,
    domicilio_cliente,
    zonas_distribucion_cliente,
    nro_whatsapp_cliente,
    rubros_ventas,
    habilitado,
    localidad_cliente,
    provincia_cliente,
    nombre_zonas_distribucion_cliente,
    contacto,
  } = request.body;
  pool.query(
    "UPDATE public.gdd_clientes_distribuciones SET id= $1, cod_cliente=$2, nombre_cliente=$3, perfilcomercial_cliente=$4, domicilio_cliente=$5, zonas_distribucion_cliente=$6, nro_whatsapp_cliente=$7, rubros_ventas=$8, habilitado=$9, localidad_cliente=$10, provincia_cliente=$11, nombre_zonas_distribucion_cliente=$12, contacto=$13 WHERE id = $1;",
    [
      id,
      cod_cliente,
      nombre_cliente,
      perfilcomercial_cliente,
      domicilio_cliente,
      zonas_distribucion_cliente,
      nro_whatsapp_cliente,
      rubros_ventas,
      habilitado,
      localidad_cliente,
      provincia_cliente,
      nombre_zonas_distribucion_cliente,
      contacto,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdd_clientes_distribucionesDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM public.gdd_clientes_distribuciones WHERE id = $1;",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

// Tabla GDD - Gestion de Distribucion Parametros

const gdd_parametros_distribuciones = (request, response) => {
  pool.query(
    "SELECT * FROM public.gdd_parametros_distribuciones",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

const gdd_parametros_distribucionesCreate = (request, response) => {
  const {
    id,
    perfil_comercial_defecto,
    dto_financiero,
    cant_dias_desde_cambios_precio,
    cant_modif_minimo,
  } = request.body;
  pool.query(
    "INSERT INTO public.gdd_parametros_distribuciones(id, perfil_comercial_defecto, dto_financiero, cant_dias_desde_cambios_precio, cant_modif_minimo) VALUES ($1, $2, $3, $4, $5);",
    [
      id,
      perfil_comercial_defecto,
      dto_financiero,
      cant_dias_desde_cambios_precio,
      cant_modif_minimo,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const gdd_parametros_distribucionesUpdate = (request, response) => {
  const {
    id,
    perfil_comercial_defecto,
    dto_financiero,
    cant_dias_desde_cambios_precio,
    cant_modif_minimo,
  } = request.body;
  pool.query(
    "UPDATE public.gdd_parametros_distribuciones SET id= $1, perfil_comercial_defecto=$2, dto_financiero=$3, cant_dias_desde_cambios_precio=$4, cant_modif_minimo=$5 WHERE id = $1;",
    [
      id,
      perfil_comercial_defecto,
      dto_financiero,
      cant_dias_desde_cambios_precio,
      cant_modif_minimo,
    ],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdd_parametros_distribucionesDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM public.gdd_parametros_distribuciones WHERE id = $1;",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const simulador_tiposdecomprobantes = async () => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM public.simulador_cobranzas_tipos_de_comprobantes",
    );
    return rows;
  } catch (error) {
    console.error("Error executing query", error);
  }
};

// Tabla Registros Financieros (Gestión Admin)
/* const getRegistrosFinancieros = (request, response) => {
    // Permite filtrar por rango de fechas si vienen en los parametros de la URL (ej: ?desde=2023-01-01&hasta=2023-01-31)
    const { desde, hasta } = request.query;
    
    let query = 'SELECT * FROM registros_financieros_dia';
    let params = [];

    if (desde && hasta) {
        query += ' WHERE fecha BETWEEN $1 AND $2';
        params = [desde, hasta];
    }

    query += ' ORDER BY fecha DESC, categoria ASC';

    pool.query(query, params, (error, results) => {
        if (error){
            throw error
        }
        response.status(200).json(results.rows)
    })
}

const getRegistrosFinancierosById = (request, response) => {
    const id = parseInt(request.params.id)

    pool.query('SELECT * FROM registros_financieros_dia WHERE id = $1', [id], (error, results) => {
        if (error){
            throw error
        }
        response.status(200).json(results.rows)
    })
}

const createRegistroFinanciero = (request, response) => {
    // El grupo es opcional, puede venir null
    const { fecha, categoria, valor, grupo } = request.body

    pool.query('INSERT INTO registros_financieros_dia (fecha, categoria, valor, grupo) VALUES ($1, $2, $3, $4) RETURNING *',
    [fecha, categoria, valor, grupo], (error, results) => {
        if (error){
            throw error
        }
        response.status(201).send(`Registro agregado correctamente`)
    })
}

const updateRegistroFinanciero = (request, response) => {
    const id = parseInt(request.params.id)
    const { fecha, categoria, valor, grupo } = request.body

    pool.query(
        'UPDATE registros_financieros_dia SET fecha = $1, categoria = $2, valor = $3, grupo = $4 WHERE id = $5',
        [fecha, categoria, valor, grupo, id], (error, results) => {
            if (error){
                throw error
            }
            response.status(200).send(`Registro modificado correctamente`)
        }
    )
}

const deleteRegistroFinanciero = (request, response) => {
    const id = parseInt(request.params.id)

    pool.query('DELETE FROM registros_financieros_dia WHERE id = $1', [id], (error, results) => {
        if (error){
            throw error
        }
        response.status(200).send(`Registro eliminado correctamente`)
    })
} */

// --- FUNCIONES FINANCIERAS MULTITABLA ---

// Helper para seleccionar la tabla correcta según el parámetro 'tipo'
const getTableName = (tipo) => {
  switch (tipo) {
    case "semana":
      return "registros_finanzas_semana";
    case "indicadores":
      return "registros_finanzas_indicadores";
    case "otros":
      return "registros_finanzas_otros";
    default:
      return "registros_finanzas_dia"; // Por defecto
  }
};

const getRegistrosFinancieros = (request, response) => {
  const { desde, hasta, tipo } = request.query; // Recibimos el tipo
  const tabla = getTableName(tipo);

  let query = `SELECT * FROM ${tabla}`; // Seguro porque viene de nuestra función switch
  let params = [];

  if (desde && hasta) {
    query += " WHERE fecha BETWEEN $1 AND $2";
    params = [desde, hasta];
  }

  // Ordenar: Las semanas a veces es mejor verlas por fecha
  query += " ORDER BY fecha DESC, id ASC";

  pool.query(query, params, (error, results) => {
    if (error) {
      console.error(error);
      return response.status(500).send(error);
    }
    response.status(200).json(results.rows);
  });
};

const createRegistroFinanciero = (request, response) => {
  const { tipo } = request.query;
  const tabla = getTableName(tipo);
  const { fecha, categoria, valor, grupo } = request.body;

  // Si la tabla no es DIA, no guardamos Grupo
  const tieneGrupo = tabla === "registros_finanzas_dia";

  const query = tieneGrupo
    ? `INSERT INTO ${tabla} (fecha, categoria, valor, grupo) VALUES ($1, $2, $3, $4) RETURNING *`
    : `INSERT INTO ${tabla} (fecha, categoria, valor) VALUES ($1, $2, $3) RETURNING *`;

  const params = tieneGrupo
    ? [fecha, categoria, valor, grupo]
    : [fecha, categoria, valor];

  pool.query(query, params, (error, results) => {
    if (error) {
      console.error(error);
      return response.status(500).send(error);
    }
    response.status(201).send(`Registro agregado a ${tabla}`);
  });
};

const updateRegistroFinanciero = (request, response) => {
  const id = parseInt(request.params.id);
  const { tipo } = request.query;
  const tabla = getTableName(tipo);
  const { fecha, categoria, valor, grupo } = request.body;

  const tieneGrupo = tabla === "registros_finanzas_dia";

  const query = tieneGrupo
    ? `UPDATE ${tabla} SET fecha = $1, categoria = $2, valor = $3, grupo = $4 WHERE id = $5`
    : `UPDATE ${tabla} SET fecha = $1, categoria = $2, valor = $3 WHERE id = $4`;

  const params = tieneGrupo
    ? [fecha, categoria, valor, grupo, id]
    : [fecha, categoria, valor, id];

  pool.query(query, params, (error, results) => {
    if (error) {
      console.error(error);
      return response.status(500).send(error);
    }
    response.status(200).send(`Registro modificado en ${tabla}`);
  });
};

const deleteRegistroFinanciero = (request, response) => {
  const id = parseInt(request.params.id);
  const { tipo } = request.query; // Necesitamos saber de qué tabla borrar
  const tabla = getTableName(tipo);

  pool.query(`DELETE FROM ${tabla} WHERE id = $1`, [id], (error, results) => {
    if (error) {
      console.error(error);
      return response.status(500).send(error);
    }
    response.status(200).send(`Registro eliminado de ${tabla}`);
  });
};

const gdc_npaconsiderar = (request, response) => {
  pool.query(
    "SELECT * FROM gdc_npaconsiderar ORDER BY id ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gdc_npaconsiderar2() {
  try {
    const response = await pool.query("SELECT * FROM gdc_npaconsiderar");
    return response.rows;
  } catch (error) {
    console.error("Error de cargar NP a considerar");
    throw error;
  }
}

const gdc_npaconsiderarCreate = (request, response) => {
  const { cod_comp, nomb_comp } = request.body;

  pool.query(
    "INSERT INTO gdc_npaconsiderar(cod_comp, nomb_comp) VALUES ($1, $2) RETURNING *",
    [cod_comp, nomb_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const gdc_npaconsiderarUpdate = (request, response) => {
  const { id, cod_comp, nomb_comp } = request.body;

  pool.query(
    /* 'UPDATE gdc_npaconsiderar SET id= $1, cod_comp= $2, nomb_comp= $3 WHERE id = $1', */
    'INSERT INTO public.gdc_npaconsiderar(id, "cod_comp", "nomb_comp") VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET "cod_comp" = $2, "nomb_comp" = $3;',
    [id, cod_comp, nomb_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdc_npaconsiderarDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM gdc_npaconsiderar WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gdc_deposanoconsiderarpstockfisico = (request, response) => {
  pool.query(
    "SELECT * FROM gdc_deposanoconsiderarpstockfisico ORDER BY id ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gdc_deposanoconsiderarpstockfisico2() {
  try {
    const response = await pool.query(
      "SELECT * FROM gdc_deposanoconsiderarpstockfisico",
    );
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Depos. a no considerar");
    throw error;
  }
}

const gdc_deposanoconsiderarpstockfisicoCreate = (request, response) => {
  const { Cod_Depos, Nombre_Depos } = request.body;

  pool.query(
    "INSERT INTO gdc_deposanoconsiderarpstockfisico(Cod_Depos, Nombre_Depos) VALUES ($1, $2) RETURNING *",
    [Cod_Depos, Nombre_Depos],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const gdc_deposanoconsiderarpstockfisicoUpdate = (request, response) => {
  const { id, Cod_Depos, Nombre_Depos } = request.body;

  pool.query(
    'INSERT INTO gdc_deposanoconsiderarpstockfisico(id, "Cod_Depos", "Nombre_Depos") VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET "Cod_Depos" = $2, "Nombre_Depos" = $3;',
    [id, Cod_Depos, Nombre_Depos],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdc_deposanoconsiderarpstockfisicoDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM gdc_deposanoconsiderarpstockfisico WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gdc_articuloscontrol = (request, response) => {
  pool.query(
    "SELECT * FROM gdc_articulos_control ORDER BY id ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gdc_articuloscontrol2() {
  try {
    const response = await pool.query("SELECT * FROM gdc_articulos_control");
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Art. Control");
    throw error;
  }
}

const gdc_articuloscontrolCreate = (request, response) => {
  const { cod_art, nomb_art } = request.body;

  pool.query(
    "INSERT INTO gdc_articulos_control(cod_art, nomb_art) VALUES ($1, $2) RETURNING *",
    [cod_art, nomb_art],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const gdc_articuloscontrolUpdate = (request, response) => {
  const { id, cod_art, nomb_art } = request.body;
  pool.query(
    "UPDATE gdc_articulos_control SET id= $1, cod_art= $2, nomb_art= $3 WHERE id = $1",
    [id, cod_art, nomb_art],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdc_articuloscontrolDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM gdc_articulos_control WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gdc_tiposremitosvtas = (request, response) => {
  pool.query(
    "SELECT * FROM gdc_tiposremitosvtas ORDER BY id ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gdc_tiposremitosvtas2() {
  try {
    const respose = await pool.query("SELECT * FROM gdc_tiposremitosvtas");
    return respose.rows;
  } catch (error) {
    console.error("Error de cargar Tipos Remitos Vtas");
    throw error;
  }
}

const gdc_tiposremitosvtasCreate = (request, response) => {
  const { cod_comp, nombre_comp } = request.body;

  pool.query(
    "INSERT INTO gdc_tiposremitosvtas(cod_comp, nombre_comp) VALUES ($1, $2) RETURNING *",
    [cod_comp, nombre_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const gdc_tiposremitosvtasUpdate = (request, response) => {
  const { id, cod_comp, nombre_comp } = request.body;

  pool.query(
    'INSERT INTO gdc_tiposremitosvtas(id, "cod_comp", "nombre_comp") VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET "cod_comp" = $2, "nombre_comp" = $3;',
    [id, cod_comp, nombre_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdc_tiposremitosvtasDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM gdc_tiposremitosvtas WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gdc_tiposcompstock = (request, response) => {
  pool.query(
    "SELECT * FROM gdc_tiposcompstock ORDER BY id ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gdc_tiposcompstock2() {
  try {
    const response = await pool.query("SELECT * FROM gdc_tiposcompstock");
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Tipos Comp. Stock");
    throw error;
  }
}

const gdc_tiposcompstockCreate = (request, response) => {
  const { cod_comp, nombre_comp } = request.body;

  pool.query(
    "INSERT INTO gdc_tiposcompstock(cod_comp, nombre_comp) VALUES ($1, $2) RETURNING *",
    [cod_comp, nombre_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const gdc_tiposcompstockUpdate = (request, response) => {
  const { id, cod_comp, nombre_comp } = request.body;

  pool.query(
    'INSERT INTO gdc_tiposcompstock(id, "cod_comp", "nombre_comp") VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET "cod_comp" = $2, "nombre_comp" = $3;',
    [id, cod_comp, nombre_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gdc_tiposcompstockDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM gdc_tiposcompstock WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gde_comprobantestock = (request, response) => {
  pool.query(
    "SELECT * FROM gde_comprobantestock ORDER BY id ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gde_comprobantestock2() {
  try {
    const response = await pool.query("SELECT * FROM gde_comprobantestock");
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Comprobanes Stock");
    throw error;
  }
}

const gde_comprobantestockCreate = (request, response) => {
  const { cod_comp, nombre_comp } = request.body;

  pool.query(
    "INSERT INTO gde_comprobantestock(cod_comp, nombre_comp) VALUES ($1, $2) RETURNING *",
    [cod_comp, nombre_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const gde_comprobantestockUpdate = (request, response) => {
  const { id, cod_comp, nombre_comp } = request.body;

  pool.query(
    'INSERT INTO gde_comprobantestock(id, "cod_comp", "nombre_comp") VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET "cod_comp" = $2, "nombre_comp" = $3;',
    [id, cod_comp, nombre_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gde_comprobantestockDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM gde_comprobantestock WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gde_deposanoconsiderar = (request, response) => {
  pool.query(
    "SELECT * FROM gde_deposanoconsiderar ORDER BY id ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gde_deposanoconsiderar2() {
  try {
    const response = await pool.query("SELECT * FROM gde_deposanoconsiderar");
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Depos a no considerar");
    throw error;
  }
}

const gde_deposanoconsiderarCreate = (request, response) => {
  const { cod_depos, nombre_depos } = request.body;

  pool.query(
    "INSERT INTO gde_deposanoconsiderar(cod_depos, nombre_depos) VALUES ($1, $2) RETURNING *",
    [cod_depos, nombre_depos],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const gde_deposanoconsiderarUpdate = (request, response) => {
  const { id, cod_depos, nombre_depos } = request.body;

  pool.query(
    'INSERT INTO gde_deposanoconsiderar(id, "cod_depos", "nombre_depos") VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET "cod_depos" = $2, "nombre_depos" = $3;',
    [id, cod_depos, nombre_depos],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gde_deposanoconsiderarDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM gde_deposanoconsiderar WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gde_npaconsiderar = (request, response) => {
  pool.query(
    "SELECT * FROM gde_npaconsiderar ORDER BY id ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gde_npaconsiderar2() {
  try {
    const response = await pool.query("SELECT * FROM gde_npaconsiderar");
    return response.rows;
  } catch (error) {
    console.error("Error de cargar NP a Considerar");
    throw error;
  }
}

const gde_npaconsiderarCreate = (request, response) => {
  const { cod_comp, nombre_comp } = request.body;

  pool.query(
    "INSERT INTO gde_npaconsiderar(cod_comp, nombre_comp) VALUES ($1, $2) RETURNING *",
    [cod_comp, nombre_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const gde_npaconsiderarUpdate = (request, response) => {
  const { id, cod_comp, nombre_comp } = request.body;

  pool.query(
    'INSERT INTO gde_npaconsiderar(id, "cod_comp", "nombre_comp") VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET "cod_comp" = $2, "nombre_comp" = $3;',
    [id, cod_comp, nombre_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gde_npaconsiderarDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM gde_npaconsiderar WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

const gde_recepcionproveedoraconsiderar = (request, response) => {
  pool.query(
    "SELECT * FROM gde_recepcionproveedoraconsiderar ORDER BY id ASC",
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).json(results.rows);
    },
  );
};

async function gde_recepcionproveedoraconsiderar2() {
  try {
    const response = await pool.query(
      "SELECT * FROM gde_recepcionproveedoraconsiderar",
    );
    return response.rows;
  } catch (error) {
    console.error("Error de cargar Recepción Proveedor a considerar");
    throw error;
  }
}

const gde_recepcionproveedoraconsiderarCreate = (request, response) => {
  const { cod_comp, nombre_comp } = request.body;

  pool.query(
    "INSERT INTO gde_recepcionproveedoraconsiderar(cod_comp, nombre_comp) VALUES ($1, $2) RETURNING *",
    [cod_comp, nombre_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(201).send(`Agregar correctamente`);
    },
  );
};

const gde_recepcionproveedoraconsiderarUpdate = (request, response) => {
  const { id, cod_comp, nombre_comp } = request.body;

  pool.query(
    'INSERT INTO gde_recepcionproveedoraconsiderar(id, "cod_comp", "nombre_comp") VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET "cod_comp" = $2, "nombre_comp" = $3;',
    [id, cod_comp, nombre_comp],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Modificado correctamente`);
    },
  );
};

const gde_recepcionproveedoraconsiderarDelete = (request, response) => {
  const id = parseInt(request.params.id);
  pool.query(
    "DELETE FROM gde_recepcionproveedoraconsiderar WHERE id = $1",
    [id],
    (error, results) => {
      if (error) {
        throw error;
      }
      response.status(200).send(`Eliminado correctamente`);
    },
  );
};

async function registrarEnvioWhatsapp({
  clienteId,
  clienteNombre,
  telefono,
  pdfFilename,
  pdfPath,
  templateName,
  mediaId,
  whatsappMessageId,
  estado,
  errorMessage = null,
  metaResponse = null,
  tipoEnvio = null,
  totalSaldo = null,
  cantidadComprobantes = null,
}) {
  const query = `
    INSERT INTO whatsapp_envios_deuda (
            cliente_id,
            cliente_nombre,
            telefono,
            pdf_filename,
            pdf_path,
            template_name,
            media_id,
            whatsapp_message_id,
            estado,
            error_message,
            meta_response,
            total_saldo,
            cantidad_comprobantes,
            tipo_envio
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
        RETURNING id
  `;

  const values = [
    clienteId,
    clienteNombre,
    telefono,
    pdfFilename,
    pdfPath,
    templateName,
    mediaId,
    whatsappMessageId,
    estado,
    errorMessage,
    metaResponse,
    totalSaldo,
    cantidadComprobantes,
    tipoEnvio,
  ];

  const result = await pool.query(query, values);
  return result.rows[0];
}

async function obtenerRegistrarEnvioWhatsapp(fecha, tipo_envio) {
  const where = [];
  const values = [];

  if (fecha) {
    values.push(fecha);
    where.push(`enviado_en::date = $${values.length}::date`);
  }

  if (tipo_envio) {
    values.push(tipo_envio);
    where.push(`tipo_envio = $${values.length}`);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const logsQuery = `
        SELECT
            id,
            cliente_id,
            cliente_nombre,
            telefono,
            pdf_filename,
            pdf_path,
            template_name,
            whatsapp_message_id,
            estado,
            error_message,
            total_saldo,
            cantidad_comprobantes,
            tipo_envio,
            enviado_en
        FROM whatsapp_envios_deuda
        ${whereSql}
        ORDER BY enviado_en DESC
        LIMIT 300
    `;

  const resumenQuery = `
        SELECT
            COALESCE(SUM(total_saldo) FILTER (WHERE estado = 'ENVIADO'), 0) AS total_notificado,
            COUNT(*) FILTER (WHERE estado = 'ENVIADO') AS cantidad_envios,
            COUNT(*) FILTER (WHERE estado = 'ERROR') AS cantidad_errores
        FROM whatsapp_envios_deuda
        ${whereSql}
    `;

  const [logsResult, resumenResult] = await Promise.all([
    pool.query(logsQuery, values),
    pool.query(resumenQuery, values),
  ]);

  /* res.json({
        rows: logsResult.rows,
        resumen: resumenResult.rows[0]
    }); */

  const result = {
    rows: logsResult.rows,
    resumen: resumenResult.rows[0],
  };

  return result;
}

async function obtenerConfigEnvio() {
  const result = await pool.query(`
    SELECT activo, cron_schedule, timezone, actualizado_en, actualizado_por
    FROM config_envio_aviso_deuda
    WHERE id = 1
  `);

  return result.rows[0];
}

async function actualizarEstadoEnvio(activo, usuario = "sistema") {
  const result = await pool.query(
    `
    UPDATE config_envio_aviso_deuda
    SET activo = $1,
        actualizado_en = CURRENT_TIMESTAMP,
        actualizado_por = $2
    WHERE id = 1
    RETURNING activo, actualizado_en, actualizado_por
    `,
    [activo, usuario],
  );

  return result.rows[0];
}

async function actualizarConfigCron({
  cronSchedule,
  timezone,
  usuario = "admin",
}) {
  const result = await pool.query(
    `
    UPDATE config_envio_aviso_deuda
    SET cron_schedule = $1,
        timezone = $2,
        actualizado_en = CURRENT_TIMESTAMP,
        actualizado_por = $3
    WHERE id = 1
    `,
    [cronSchedule, timezone, usuario],
  );

  return result.rows[0];
}

async function obtenerRegistrarEnvioWhatsappPDF(id) {
  const result = await pool.query(
    `SELECT
      id,
      cliente_id,
      cliente_nombre,
      pdf_filename,
      pdf_path
      FROM whatsapp_envios_deuda
    WHERE id = $1`,
    [id],
  );
  return result.rows;
}

async function select_gv_articulos_omitidos() {
  const result = await pool.query("SELECT * FROM gv_articulos_omitidos");
  return result.rows;
}

async function insert_gv_articulos_omitidos(cod_art, nombre_art) {
  const result = await pool.query(
    "INSERT INTO gv_articulos_omitidos (codigo_articulo, descripcion, activo, actualizado_en) VALUES ($1, $2, $3, CURRENT_TIMESTAMP) RETURNING *",
    [cod_art, nombre_art, true],
  );
  return result.rows;
}

async function update_gv_articulos_omitidos(cod_art, nombre_art, boolean) {
  const result = await pool.query(
    "UPDATE gv_articulos_omitidos SET codigo_articulo = $1, descripcion = $2, activo = $3 WHERE codigo_articulo = $4 RETURNING *",
    [cod_art, nombre_art, boolean, cod_art],
  );
  return result.rows;
}

async function delete_gv_articulos_omitidos(cod_art) {
  const result = await pool.query(
    "DELETE FROM gv_articulos_omitidos WHERE codigo_articulo = $1",
    [cod_art],
  );
  return result.rows;
}

async function select_gv_compradores() {
  const result = await pool.query("SELECT * FROM gv_compradores");
  return result.rows;
}

async function insert_gv_compradores(codigo_comprador, nombre_comprador) {
  const result = await pool.query(
    "INSERT INTO gv_compradores (codigo_comprador, nombre_comprador, activo, actualizado_en) VALUES ($1, $2, $3, CURRENT_TIMESTAMP) RETURNING *",
    [codigo_comprador, nombre_comprador, true],
  );
  return result.rows;
}

async function update_gv_compradores(
  codigo_comprador,
  nombre_comprador,
  boolean,
) {
  const result = await pool.query(
    "UPDATE gv_compradores SET codigo_comprador = $1, nombre_comprador = $2, activo = $3 WHERE codigo_comprador = $4 RETURNING *",
    [codigo_comprador, nombre_comprador, boolean, codigo_comprador],
  );
  return result.rows;
}

async function delete_gv_compradores(codigo_comprador) {
  const result = await pool.query(
    "DELETE FROM gv_compradores WHERE codigo_comprador = $1",
    [codigo_comprador],
  );
  return result.rows;
}

async function select_gv_depositos_excluidos() {
  const result = await pool.query("SELECT * FROM gv_depositos_excluidos");
  return result.rows;
}

async function insert_gv_depositos_excluidos(cod_deposito, nombre_deposito) {
  const result = await pool.query(
    "INSERT INTO gv_depositos_excluidos (codigo_deposito, nombre_deposito, activo, actualizado_en) VALUES ($1, $2, $3, CURRENT_TIMESTAMP) RETURNING *",
    [cod_deposito, nombre_deposito, true],
  );
  return result.rows;
}

async function update_gv_depositos_excluidos(
  cod_deposito,
  nombre_deposito,
  boolean,
) {
  const result = await pool.query(
    "UPDATE gv_depositos_excluidos SET codigo_deposito = $1, nombre_deposito = $2, activo = $3 WHERE codigo_deposito = $4 RETURNING *",
    [cod_deposito, nombre_deposito, boolean, cod_deposito],
  );
  return result.rows;
}

async function delete_gv_depositos_excluidos(cod_deposito) {
  const result = await pool.query(
    "DELETE FROM gv_depositos_excluidos WHERE codigo_deposito = $1",
    [cod_deposito],
  );
  return result.rows;
}

async function select_gv_depositos_exhibidos() {
  const result = await pool.query("SELECT * FROM gv_depositos_exhibidos");
  return result.rows;
}

async function insert_gv_depositos_exhibidos(cod_deposito, descripcion) {
  const result = await pool.query(
    "INSERT INTO gv_depositos_exhibidos (codigo_deposito, descripcion, activo, actualizado_en) VALUES ($1, $2, $3, CURRENT_TIMESTAMP) RETURNING *",
    [cod_deposito, descripcion, true],
  );
  return result.rows;
}

async function update_gv_depositos_exhibidos(
  cod_deposito,
  descripcion,
  boolean,
) {
  const result = await pool.query(
    "UPDATE gv_depositos_exhibidos SET codigo_deposito = $1, descripcion = $2, activo = $3 WHERE codigo_deposito = $4 RETURNING *",
    [cod_deposito, descripcion, boolean, cod_deposito],
  );
  return result.rows;
}

async function delete_gv_depositos_exhibidos(cod_deposito) {
  const result = await pool.query(
    "DELETE FROM gv_depositos_exhibidos WHERE codigo_deposito = $1",
    [cod_deposito],
  );
  return result.rows;
}

async function select_gv_tipos_articulo() {
  const result = await pool.query("SELECT * FROM public.gv_tipos_articulo");
  return result.rows;
}

async function insert_gv_tipos_articulo(cod_tipo, nombre_tipo) {
  const result = await pool.query(
    "INSERT INTO gv_tipos_articulo (codigo_tipo_articulo, nombre_tipo_articulo, activo, actualizado_en) VALUES ($1, $2, $3, CURRENT_TIMESTAMP) RETURNING *",
    [cod_tipo, nombre_tipo, true],
  );
  return result.rows;
}

async function update_gv_tipos_articulo(cod_tipo, nombre_tipo, boolean) {
  const result = await pool.query(
    "UPDATE gv_tipos_articulo SET codigo_tipo_articulo = $1, nombre_tipo_articulo = $2, activo = $3 WHERE codigo_tipo_articulo = $4 RETURNING *",
    [cod_tipo, nombre_tipo, boolean, cod_tipo],
  );
  return result.rows;
}

async function delete_gv_tipos_articulo(cod_tipo) {
  const result = await pool.query(
    "DELETE FROM gv_tipos_articulo WHERE codigo_tipo_articulo = $1",
    [cod_tipo],
  );
  return result.rows;
}

async function select_gv_tipos_comprobante_recepcion() {
  const result = await pool.query(
    "SELECT * FROM gv_tipos_comprobante_recepcion",
  );
  return result.rows;
}

async function insert_gv_tipos_comprobante_recepcion(cod_tipo, nombre_tipo) {
  const result = await pool.query(
    "INSERT INTO gv_tipos_comprobante_recepcion (codigo_tipo_comprobante, nombre_tipo_comprobante, activo, actualizado_en) VALUES ($1, $2, $3, CURRENT_TIMESTAMP) RETURNING *",
    [cod_tipo, nombre_tipo, true],
  );
  return result.rows;
}

async function update_gv_tipos_comprobante_recepcion(
  cod_tipo,
  nombre_tipo,
  boolean,
) {
  const result = await pool.query(
    "UPDATE gv_tipos_comprobante_recepcion SET codigo_tipo_comprobante = $1, nombre_tipo_comprobante = $2, activo = $3 WHERE codigo_tipo_comprobante = $4 RETURNING *",
    [cod_tipo, nombre_tipo, boolean, cod_tipo],
  );
  return result.rows;
}

async function delete_gv_tipos_comprobante_recepcion(cod_tipo) {
  const result = await pool.query(
    "DELETE FROM gv_tipos_comprobante_recepcion WHERE codigo_tipo_comprobante = $1",
    [cod_tipo],
  );
  return result.rows;
}

async function select_gv_tipos_npca() {
  const result = await pool.query("SELECT * FROM gv_tipos_npca");
  return result.rows;
}

async function insert_gv_tipos_npca(cod_tipo, nombre_tipo) {
  const result = await pool.query(
    "INSERT INTO gv_tipos_npca (codigo_tipo_npca, nombre_tipo_npca, activo, actualizado_en) VALUES ($1, $2, $3, CURRENT_TIMESTAMP) RETURNING *",
    [cod_tipo, nombre_tipo, true],
  );
  return result.rows;
}

async function update_gv_tipos_npca(cod_tipo, nombre_tipo, boolean) {
  const result = await pool.query(
    "UPDATE gv_tipos_npca SET codigo_tipo_npca = $1, nombre_tipo_npca = $2, activo = $3 WHERE codigo_tipo_npca = $4 RETURNING *",
    [cod_tipo, nombre_tipo, boolean, cod_tipo],
  );
  return result.rows;
}

async function delete_gv_tipos_npca(cod_tipo) {
  const result = await pool.query(
    "DELETE FROM gv_tipos_npca WHERE codigo_tipo_npca = $1",
    [cod_tipo],
  );
  return result.rows;
}

async function simulador_mediosdepagos() {
  const result = await pool.query(
    "SELECT * FROM public.simulador_cobranzas_medios_de_pagos",
  );
  return result.rows;
}

async function createArticuloNuevoWeb(codigo_art, nombre_art) {
  const result = await pool.query(
    `INSERT INTO public.articulos (publicado, codigo_art, nombre_art, marcar_nuevo, mostrar_inicio, outlet, orden_art, bloq_vtas, min_para_web, stock, categorias1, categorias2, categorias3, categorias4, copete, descripcion)
     SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16
     WHERE NOT EXISTS (
       SELECT 1 FROM public.articulos WHERE codigo_art = $2
     )
     RETURNING *`,
    [
      false,
      codigo_art,
      nombre_art,
      true,
      false,
      false,
      0,
      false,
      0,
      0,
      "999999",
      "",
      "",
      "",
      "",
      "",
    ],
  );
  return result.rows;
}

async function get_gfparametrosiva() {
  const result = await pool.query("SELECT * FROM gf_parametros_iva");
  return result.rows;
}

async function update_gfparametrosiva(
  division,
  empresa,
  cuenta_iva_debito,
  cuenta_iva_credito,
) {
  const result = await pool.query(
    "UPDATE gf_parametros_iva SET empresa = $1, cuenta_iva_debito = $2, cuenta_iva_credito = $3 WHERE division = $4 RETURNING *",
    [empresa, cuenta_iva_debito, cuenta_iva_credito, division],
  );
  return result.rows;
}

async function insert_gfparametrosiva(
  division,
  empresa,
  cuenta_iva_debito,
  cuenta_iva_credito,
) {
  const result = await pool.query(
    "INSERT INTO gf_parametros_iva (division, empresa, cuenta_iva_debito, cuenta_iva_credito) VALUES ($1, $2, $3, $4) RETURNING *",
    [division, empresa, cuenta_iva_debito, cuenta_iva_credito],
  );
  return result.rows;
}

async function delete_gfparametrosiva(division) {
  const result = await pool.query(
    "DELETE FROM gf_parametros_iva WHERE division = $1",
    [division],
  );
  return result.rows;
}

export default {
  getDeposANoConsiderar,
  getDeposANoConsiderar_2,
  getDeposANoConsiderarByCod,
  createDepos,
  updateDepos,
  deleteDepos,
  getNPaConsiderar,
  getNPaConsiderar_2,
  getNPaConsiderarByCod,
  createNP,
  updateNP,
  deleteNP,
  getDimensionesCont,
  getDimensionesContById,
  createDimensionesCont,
  updateDimensionesCont,
  deleteDimensionesCont,
  getMovContenedores,
  getMovContenedoresById,
  createMovContenedores,
  updateMovContenedores,
  deleteMovContenedores,
  getListadePrecioBUI,
  getListadePrecioBUI2,
  getListadePrecioBUIById,
  createListadePrecioBUI,
  updateListadePrecioBUI,
  deleteListadePrecioBUI,
  getTablas,
  getTablasById,
  createTablas,
  updateTablas,
  deleteTablas,
  getConstSecoArmadoConfig1,
  getConstSecoArmadoConfig1ById,
  createConstSecoArmadoConfig1,
  updateConstSecoArmadoConfig1,
  deleteConstSecoArmadoConfig1,
  getConstSecoArmadoConfig2,
  getConstSecoArmadoConfig2ByCod,
  createConstSecoArmadoConfig2,
  updateConstSecoArmadoConfig2,
  deleteConstSecoArmadoConfig2,
  getConstSecoNombresConfig,
  getConstSecoNombresConfigByCod,
  createConstSecoNombresConfig,
  updateConstSecoNombresConfig,
  deleteConstSecoNombresConfig,
  getConstSecoArmadoConfig1_2,
  getConstSecoArmadoConfig2_2,
  getConstSecoNombresConfig_2,
  getSetsVentas,
  getSetsVentas_2,
  getSetsVentasByCod,
  createSetsVentas,
  updateSetsVentas,
  deleteSetsVentas,
  getFamiliaArt,
  getFamiliaArt_2,
  getFamiliaArtById,
  createFamiliaArt,
  updateFamiliaArt,
  deleteFamiliaArt,
  getVincularArtFamilia,
  getVincularArtFamilia_2,
  getVincularArtFamiliaByCod,
  updateVincularArtFamilia,
  createVincularArtFamilia,
  deleteVincularArtFamilia,
  getProductosDistribucion,
  getProductosDistribucion_2,
  getProductosDistribucionByCod,
  updateProductosDistribucion,
  createProductosDistribucion,
  deleteProductosDistribucion,
  getRubrosVtas,
  getRubrosVtas_2,
  getRubrosVtasByCod,
  updateRubrosVtas,
  createRubrosVtas,
  deleteRubrosVtas,
  getFamiliaDist,
  getFamiliaDist_2,
  updateFamiliaDist,
  createFamiliaDist,
  deleteFamiliaDist,
  getFamArtDist,
  getFamArtDistByCod,
  updateFamArtDist,
  createFamArtDist,
  deleteFamArtDist,
  getCartelManual,
  getCartelManualbyId,
  updateCartelManual,
  createCartelManual,
  deleteCartelManual,
  getDespositoNoAConsiderarParaStockFisico,
  getDespositoNoAConsiderarParaStockFisico2,
  updateDespositoNoAConsiderarParaStockFisico,
  createDespositoNoAConsiderarParaStockFisico,
  deleteDespositoNoAConsiderarParaStockFisico,
  getCategoriasWeb,
  updateCategoriasWeb,
  createCategoriasWeb,
  deleteCategoriasWeb,
  getArticulosWeb,
  updateArticulosWeb,
  createArticulosWeb,
  deleteArticulosWeb,
  getActualizacionWeb,
  getActualizacionWeb2,
  UpdateActualizacionWeb,
  CreateActualizacionWeb,
  deleteActualizacionWeb,
  UpdateActualizacionWebNow,
  UpdateActualizacionWebNow2,
  UpdateActualizacionWebCron,
  UpdateActualizacionWebChecked,
  getComprobantesAOmitir,
  getComprobantesAOmitir2,
  updateComprobantesAOmitir,
  createComprobantesAOmitir,
  deleteComprobantesAOmitir,
  getRemitosVtas,
  getRemitosVtas2,
  updateRemitosVtas,
  createRemitosVtas,
  deleteRemitosVtas,
  getCalesCementosPlasticor,
  getCalesCementosPlasticor2,
  updateCalesCementosPlasticor,
  createCalesCementosPlasticor,
  deleteCalesCementosPlasticor,
  getClientesCtaCte,
  getClientesCtaCte2,
  updateClientesCtaCte,
  createClientesCtaCte,
  deleteClientesCtaCte,
  getAcindarClasifClientes,
  getAcindarClasifClientes2,
  updateClasifClientes,
  createClasifClientes,
  deleteClasifClientes,
  getAcindarComprobantes,
  getAcindarComprobantes2,
  updateAcindarComprobantes,
  createAcindarComprobantes,
  deleteAcindarComprobantes,
  getAcindarEquivalCodFactorCant,
  getAcindarEquivalCodFactorCant2,
  updateAcindarEquivalCodFactorCant,
  createAcindarEquivalCodFactorCant,
  deleteAcindarEquivalCodFactorCant,
  getFiltroAcindarPTF,
  getFiltroAcindarPTF2,
  updateFiltroAcindarPTF,
  createFiltroAcindarPTF,
  deleteFiltroAcindarPTF,
  getArtsClasif5StockManual,
  getArtsClasif5StockManual2,
  updateArtsClasif5StockManual,
  createArtsClasif5StockManual,
  deleteArtsClasif5StockManual,
  getArtsClasif5AlConsultar,
  getArtsClasif5AlConsultar2,
  updateArtsClasif5AlConsultar,
  createArtsClasif5AlConsultar,
  deleteArtsClasif5AlConsultar,
  gdc_modosdestockminimo,
  gdc_modosdestockminimo2,
  gdc_modosdestockminimodelete,
  gdc_modosdestockminimocreate,
  gdc_modosdestockminimoupdate,
  gdc_clasif8artquesecompran,
  gdc_clasif8artquesecompran2,
  gdc_clasif8artquesecompranUpdate,
  gdc_clasif8artquesecompranDelete,
  gdc_deposanoconsiderarparastock,
  gdc_deposanoconsiderarparastock2,
  gdc_deposanoconsiderarparastockUpdate,
  gdc_deposanoconsiderarparastockDelete,
  gdc_npstockcompromvtasespecialespendentregaaclientes,
  gdc_npstockcompromvtasespecialespendentregaaclientes2,
  gdc_npstockcompromvtasespecialespendentregaaclientesUpdate,
  gdc_npstockcompromvtasespecialespendentregaaclientesDelete,
  gdc_chapastiposqueladefinen,
  gdc_chapastiposqueladefinen2,
  gdc_chapastiposqueladefinenUpdate,
  gdc_chapastiposqueladefinenDelete,
  gdc_remitosdeventas,
  gdc_remitosdeventas2,
  gdc_remitosdeventasUpdate,
  gdc_remitosdeventasDelete,
  getArticulosWeb2,
  getCategoriasWeb2,
  gdd_clientes_distribuciones,
  gdd_clientes_distribucionesCreate,
  gdd_clientes_distribucionesUpdate,
  gdd_clientes_distribucionesDelete,
  gdd_parametros_distribuciones,
  gdd_parametros_distribucionesCreate,
  gdd_parametros_distribucionesUpdate,
  gdd_parametros_distribucionesDelete,
  simulador_tiposdecomprobantes,
  getRegistrosFinancieros,
  createRegistroFinanciero,
  updateRegistroFinanciero,
  deleteRegistroFinanciero,
  gdc_npaconsiderar,
  gdc_npaconsiderar2,
  gdc_npaconsiderarCreate,
  gdc_npaconsiderarUpdate,
  gdc_npaconsiderarDelete,
  gdc_deposanoconsiderarpstockfisico,
  gdc_deposanoconsiderarpstockfisico2,
  gdc_deposanoconsiderarpstockfisicoCreate,
  gdc_deposanoconsiderarpstockfisicoUpdate,
  gdc_deposanoconsiderarpstockfisicoDelete,
  gdc_articuloscontrol,
  gdc_articuloscontrol2,
  gdc_articuloscontrolCreate,
  gdc_articuloscontrolUpdate,
  gdc_articuloscontrolDelete,
  gdc_tiposremitosvtas,
  gdc_tiposremitosvtas2,
  gdc_tiposremitosvtasCreate,
  gdc_tiposremitosvtasUpdate,
  gdc_tiposremitosvtasDelete,
  gdc_tiposcompstock,
  gdc_tiposcompstock2,
  gdc_tiposcompstockCreate,
  gdc_tiposcompstockUpdate,
  gdc_tiposcompstockDelete,
  gde_comprobantestock,
  gde_comprobantestock2,
  gde_comprobantestockCreate,
  gde_comprobantestockUpdate,
  gde_comprobantestockDelete,
  gde_deposanoconsiderar,
  gde_deposanoconsiderar2,
  gde_deposanoconsiderarCreate,
  gde_deposanoconsiderarUpdate,
  gde_deposanoconsiderarDelete,
  gde_npaconsiderar,
  gde_npaconsiderar2,
  gde_npaconsiderarCreate,
  gde_npaconsiderarUpdate,
  gde_npaconsiderarDelete,
  gde_recepcionproveedoraconsiderar,
  gde_recepcionproveedoraconsiderar2,
  gde_recepcionproveedoraconsiderarCreate,
  gde_recepcionproveedoraconsiderarUpdate,
  gde_recepcionproveedoraconsiderarDelete,
  registrarEnvioWhatsapp,
  obtenerConfigEnvio,
  actualizarEstadoEnvio,
  obtenerRegistrarEnvioWhatsapp,
  actualizarConfigCron,
  obtenerRegistrarEnvioWhatsappPDF,
  select_gv_articulos_omitidos,
  insert_gv_articulos_omitidos,
  update_gv_articulos_omitidos,
  delete_gv_articulos_omitidos,
  select_gv_compradores,
  insert_gv_compradores,
  update_gv_compradores,
  delete_gv_compradores,
  select_gv_depositos_excluidos,
  insert_gv_depositos_excluidos,
  update_gv_depositos_excluidos,
  delete_gv_depositos_excluidos,
  select_gv_depositos_exhibidos,
  insert_gv_depositos_exhibidos,
  update_gv_depositos_exhibidos,
  delete_gv_depositos_exhibidos,
  select_gv_tipos_articulo,
  insert_gv_tipos_articulo,
  update_gv_tipos_articulo,
  delete_gv_tipos_articulo,
  select_gv_tipos_comprobante_recepcion,
  insert_gv_tipos_comprobante_recepcion,
  update_gv_tipos_comprobante_recepcion,
  delete_gv_tipos_comprobante_recepcion,
  select_gv_tipos_npca,
  insert_gv_tipos_npca,
  update_gv_tipos_npca,
  delete_gv_tipos_npca,
  simulador_mediosdepagos,
  createArticuloNuevoWeb,
  get_gfparametrosiva,
  update_gfparametrosiva,
  insert_gfparametrosiva,
  delete_gfparametrosiva,
};
