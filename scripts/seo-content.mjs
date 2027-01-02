/**
 * Structured SEO content for:
 *   1. ES_CAT_META       — 14 Spanish category hubs (/ayuda/<esSlug>)
 *   2. ES_NO_SSN_META    — Spanish No-SSN & Immigrant-friendly hub (/ayuda/sin-seguro-social)
 *   3. SPECIAL_HUBS      — 4 dedicated NC directory hubs (/help/*, 2 paired with /ayuda/*)
 *   4. NC_GUIDES         — 10 English Action Guides (/guides/<slug>)
 *   5. ES_GUIDES         — 4 Spanish Action Guides (/ayuda/<slug>)
 *
 * Imported by scripts/build-seo.mjs.
 */

export const ES_CAT_META = {
  "food-and-meals": {
    esSlug: "comida-y-despensas",
    esH1: "Despensas de Comida Gratis y Bancos de Alimentos en Carolina del Norte",
    esShort: "Comida y Despensas",
    esSeoTitle: "Comida Gratis y Despensas en NC — Bancos de Alimentos",
    esSeoDesc: "Encuentra despensas de comida gratis, mercados móviles, comidas calientes, SNAP y WIC en los 100 condados de NC. Muchas no piden Seguro Social.",
    esIntro: "Encuentra despensas de comida gratis, bancos de alimentos, mercados móviles, comidas calientes y oficinas de SNAP / WIC en los 100 condados de Carolina del Norte. Muchas despensas no piden Seguro Social.",
    esFaqs: [
      {
        q: "¿Dónde puedo conseguir comida gratis hoy en Carolina del Norte?",
        a: "Explora tu condado o ciudad para ver despensas de alimentos, iglesias y mercados móviles con horarios y teléfonos verificados, o llama gratis al 2-1-1 las 24 horas (atención en español)."
      },
      {
        q: "¿Las despensas de comida en Carolina del Norte piden número de Seguro Social?",
        a: "La gran mayoría de las despensas comunitarias, iglesias y bancos de alimentos en NC no piden Seguro Social. Solo llama antes de ir para confirmar los días y horarios de entrega."
      }
    ]
  },
  "rent-and-housing": {
    esSlug: "renta-y-vivienda",
    esH1: "Ayuda para Pagar la Renta y Vivienda en Carolina del Norte",
    esShort: "Renta y Vivienda",
    esSeoTitle: "Ayuda para Pagar la Renta y Vivienda en NC (Gratis)",
    esSeoDesc: "Programas de emergencia para pagar alquiler atrasado, evitar desalojos, depósitos, Sección 8 y ayuda para propietarios en los 100 condados de NC.",
    esIntro: "Encuentra programas de emergencia para pagar el alquiler, prevención de desalojos, depósitos de seguridad, autoridades de vivienda (Sección 8) y reparación de viviendas en Carolina del Norte.",
    esFaqs: [
      {
        q: "¿Dónde puedo pedir ayuda de emergencia para pagar la renta en Carolina del Norte?",
        a: "Organizaciones locales como Salvation Army, St. Vincent de Paul, ministerios de crisis y agencias de acción comunitaria ofrecen fondos de emergencia para renta. Llama al 2-1-1 para saber qué agencias tienen fondos disponibles hoy en tu condado."
      },
      {
        q: "¿Cómo puedo solicitar vivienda subsidiada o Sección 8 en NC?",
        a: "Comunícate con la Autoridad de Vivienda (Housing Authority) de tu ciudad o condado en nuestro directorio para conocer las listas de espera de vales de vivienda (Sección 8) y vivienda pública."
      }
    ]
  },
  "emergency-shelter": {
    esSlug: "refugios-de-emergencia",
    esH1: "Refugios de Emergencia para Familias y Personas sin Hogar en NC",
    esShort: "Refugios de Emergencia",
    esSeoTitle: "Refugios de Emergencia Gratis en Carolina del Norte",
    esSeoDesc: "Encuentra refugios nocturnos, refugios familiares, vivienda transicional y líneas 24/7 en NC. La mayoría no pide Seguro Social. Llama al 2-1-1.",
    esIntro: "Encuentra refugios nocturnos de emergencia, refugios familiares, vivienda transicional y líneas de ingreso coordinado en todo Carolina del Norte.",
    esFaqs: [
      {
        q: "¿Cómo encuentro un refugio abierto esta noche en Carolina del Norte?",
        a: "Llama gratis al 2-1-1 las 24 horas (atención en español) para consultar disponibilidad de camas y líneas de ingreso coordinado en tu condado. Siempre llama antes de ir para confirmar el horario de admisión."
      },
      {
        q: "¿Hay refugios confidenciales para víctimas de violencia doméstica en NC?",
        a: "Sí. Llama gratis las 24 horas a la Línea Nacional de Violencia Doméstica al 1-800-799-7233 (español disponible) para conectarte con un refugio confidencial en tu condado."
      }
    ]
  },
  "utilities": {
    esSlug: "luz-gas-y-agua",
    esH1: "Ayuda para Pagar Facturas de Luz, Gas y Agua en Carolina del Norte",
    esShort: "Luz, Gas y Agua",
    esSeoTitle: "Ayuda para Facturas de Luz, Gas y Agua en NC (LIEAP/CIP)",
    esSeoDesc: "¿Tienes aviso de corte de luz, gas o agua en NC? Encuentra ayuda urgente con CIP, LIEAP, descuentos Lifeline y ministerios locales en tu condado.",
    esIntro: "Encuentra ayuda de emergencia para evitar cortes de electricidad, gas, propano o agua: programas estatales CIP y LIEAP, descuentos Lifeline de teléfono/internet y ministerios locales.",
    esFaqs: [
      {
        q: "¿Cómo consigo ayuda si tengo un aviso de corte de luz o gas en NC?",
        a: "Solicita el Programa de Intervención de Crisis (CIP) todo el año o LIEAP en invierno a través de NC ePASS (epass.nc.gov) o en el Departamento de Servicios Sociales (DSS) de tu condado. También llama a tu compañía de luz para pedir una extensión."
      }
    ]
  },
  "healthcare-and-medicaid": {
    esSlug: "clinicas-gratis-y-medicaid",
    esH1: "Clínicas Médicas Gratis, Dentistas Económicos y Medicaid en NC",
    esShort: "Salud, Dental y Medicaid",
    esSeoTitle: "Clínicas Gratis, Dentistas Económicos y Medicaid en NC",
    esSeoDesc: "Atención médica y dental gratis o según tus ingresos en NC: clínicas comunitarias FQHC sin SSN, medicinas gratis con NC MedAssist y Medicaid.",
    esIntro: "Encuentra clínicas comunitarias gratuitas o de tarifa reducida según tus ingresos, departamentos de salud del condado, clínicas dentales económicas, medicinas gratis con NC MedAssist y Medicaid de NC.",
    esFaqs: [
      {
        q: "¿Dónde puedo ver a un médico o dentista sin seguro médico en Carolina del Norte?",
        a: "Las clínicas comunitarias gratuitas (NCAFCC), los centros de salud comunitarios con escala de ingresos (FQHC) y los departamentos de salud del condado atienden a personas sin seguro médico."
      },
      {
        q: "¿Cómo puedo obtener medicinas recetadas gratis en Carolina del Norte?",
        a: "NC MedAssist (1-866-331-1348) ofrece medicamentos recetados gratuitos por correo para residentes elegibles sin seguro en los 100 condados de Carolina del Norte."
      }
    ]
  },
  "mental-health-and-crisis": {
    esSlug: "salud-mental-y-crisis",
    esH1: "Ayuda Gratuita de Salud Mental, Crisis y Violencia Doméstica en NC",
    esShort: "Salud Mental y Crisis",
    esSeoTitle: "Salud Mental Gratis, Consejería y Línea 988 en NC",
    esSeoDesc: "Apoyo emocional gratis 24/7 en español (988 opción 2), consejería de bajo costo, violencia doméstica y clínicas de crisis en Carolina del Norte.",
    esIntro: "Líneas de crisis 24/7 en español (988 opción 2), consejería de bajo costo, apoyo contra la violencia doméstica, programas de recuperación y líneas de apoyo entre pares en Carolina del Norte.",
    esFaqs: [
      {
        q: "¿A quién puedo llamar gratis en español por una crisis emocional en NC?",
        a: "Llama o envía un mensaje de texto al 988 las 24 horas y presiona 2 para hablar gratis y de forma confidencial en español."
      }
    ]
  },
  "childcare-and-family": {
    esSlug: "cuidado-infantil-y-familia",
    esH1: "Cuidado Infantil, WIC, SNAP y Apoyo Familiar en Carolina del Norte",
    esShort: "Cuidado Infantil y Familia",
    esSeoTitle: "Cuidado Infantil, WIC, DSS y Apoyo Familiar en NC",
    esSeoDesc: "Oficinas de DSS, subsidios de guardería, NC Pre-K gratis, Smart Start, WIC y capacitación laboral NCWorks en los 100 condados de Carolina del Norte.",
    esIntro: "Encuentra oficinas de DSS del condado, subsidios de cuidado infantil, NC Pre-K, Smart Start, oficinas de WIC, comidas de verano y capacitación laboral gratuita con NCWorks.",
    esFaqs: [
      {
        q: "¿Cómo solicito WIC para mujeres embarazadas y niños menores de 5 años en NC?",
        a: "Comunícate con la oficina de WIC del departamento de salud de tu condado. WIC ofrece alimentos nutritivos, fórmula infantil y apoyo de lactancia gratis, sin requerir estatus migratorio específico."
      }
    ]
  },
  "diapers-and-baby-supplies": {
    esSlug: "panales-y-bebe",
    esH1: "Bancos de Pañales Gratis, Fórmula y Artículos de Bebé en NC",
    esShort: "Pañales y Bebé",
    esSeoTitle: "Pañales Gratis, Fórmula y Artículos de Bebé en NC",
    esSeoDesc: "Encuentra bancos de pañales gratis, toallitas, fórmula infantil, ropa de bebé y centros de apoyo para padres en NC. Sin Seguro Social ni cuenta.",
    esIntro: "Encuentra bancos de pañales gratuitos, toallitas húmedas, fórmula infantil, ropa de bebé y centros de apoyo para padres en Carolina del Norte.",
    esFaqs: [
      {
        q: "¿Dónde puedo conseguir pañales y toallitas gratis en Carolina del Norte?",
        a: "El Diaper Bank of North Carolina, centros de recursos familiares, centros de embarazo y despensas locales entregan pañales gratis. Llama antes de ir para confirmar las tallas disponibles."
      }
    ]
  },
  "free-clothing": {
    esSlug: "ropa-y-calzado-gratis",
    esH1: "Ropa Gratis, Abrigos de Invierno y Ropa Escolar en Carolina del Norte",
    esShort: "Ropa y Calzado",
    esSeoTitle: "Ropa Gratis, Abrigos y Uniformes Escolares en NC",
    esSeoDesc: "Roperos comunitarios gratuitos, abrigos de invierno, ropa escolar para niños, calzado y vestimenta para entrevistas de trabajo en Carolina del Norte.",
    esIntro: "Encuentra roperos comunitarios gratuitos, abrigos de invierno, ropa escolar para niños, zapatos y ropa formal para entrevistas de trabajo en Carolina del Norte.",
    esFaqs: [
      {
        q: "¿Dónde puedo conseguir ropa gratis para mi familia en NC?",
        a: "Ministerios comunitarios, iglesias y roperos locales ofrecen ropa gratis para niños y adultos. La mayoría no requiere cita ni Seguro Social."
      }
    ]
  },
  "transportation": {
    esSlug: "transporte-gratis",
    esH1: "Transporte Médico Gratuito y Transporte Comunitario en NC",
    esShort: "Transporte",
    esSeoTitle: "Transporte Médico Gratis (Medicaid) y Tránsito en NC",
    esSeoDesc: "Solicita transporte médico gratis de Medicaid (NEMT), transporte rural del condado y traslados para adultos mayores en los 100 condados de NC.",
    esIntro: "Encuentra transporte médico gratuito de Medicaid (NEMT), transporte público rural del condado y traslados para adultos mayores en los 100 condados de Carolina del Norte.",
    esFaqs: [
      {
        q: "¿Cómo consigo transporte gratis a mis citas médicas en Carolina del Norte?",
        a: "Los miembros de NC Medicaid pueden pedir transporte médico gratuito (NEMT) a través de su plan de salud o el DSS de su condado con 2 a 3 días hábiles de anticipación."
      }
    ]
  },
  "personal-care-and-hygiene": {
    esSlug: "higiene-personal",
    esH1: "Artículos de Higiene Gratis, Duchas y Lavandería en Carolina del Norte",
    esShort: "Higiene Personal",
    esSeoTitle: "Artículos de Higiene Gratis, Duchas y Lavandería en NC",
    esSeoDesc: "Encuentra kits de aseo personal gratis, productos menstruales, duchas comunitarias y vales de lavandería en Carolina del Norte. Sin registro.",
    esIntro: "Encuentra artículos de aseo personal gratuitos, productos menstruales, duchas comunitarias y vales de lavandería en Carolina del Norte.",
    esFaqs: [
      {
        q: "¿Dónde ofrecen artículos de higiene, duchas o lavandería gratis en NC?",
        a: "Centros de día, socios del Diaper Bank of NC, despensas y ministerios locales entregan kits de higiene y acceso a duchas o lavandería gratuita."
      }
    ]
  },
  "household-goods": {
    esSlug: "muebles-y-hogar",
    esH1: "Muebles Gratis, Camas y Artículos del Hogar en Carolina del Norte",
    esShort: "Muebles y Hogar",
    esSeoTitle: "Muebles Gratis, Camas para Niños y Colchones en NC",
    esSeoDesc: "Bancos de muebles gratuitos, camas gratis para niños con Sleep in Heavenly Peace, colchones y utensilios básicos del hogar en Carolina del Norte.",
    esIntro: "Encuentra bancos de muebles gratuitos, camas para niños, colchones y utensilios básicos para familias que se mudan a una vivienda en Carolina del Norte.",
    esFaqs: [
      {
        q: "¿Cómo puedo obtener muebles gratis o una cama para mis hijos en NC?",
        a: "Bancos de muebles regionales, capítulos de Sleep in Heavenly Peace y vales de Salvation Army entregan camas y muebles gratuitos; algunos piden una referencia de un trabajador social o escuela."
      }
    ]
  },
  "tax-and-financial-help": {
    esSlug: "impuestos-y-finanzas",
    esH1: "Preparación Gratis de Impuestos (VITA) y Ayuda Financiera en NC",
    esShort: "Impuestos y Finanzas",
    esSeoTitle: "Impuestos Gratis (VITA) y Ayuda Financiera en NC",
    esSeoDesc: "Prepara tus impuestos gratis en NC con centros IRS VITA (aceptan SSN e ITIN), AARP Tax-Aide, MyFreeTaxes y programas de ayuda financiera urgente.",
    esIntro: "Encuentra sitios gratuitos de preparación de impuestos IRS VITA y AARP Tax-Aide, asesoría financiera y ayuda de recuperación por desastres en Carolina del Norte.",
    esFaqs: [
      {
        q: "¿Dónde puedo hacer mis impuestos gratis en Carolina del Norte?",
        a: "Los centros IRS VITA y AARP Tax-Aide preparan declaraciones federales y estatales sin costo para familias de ingresos bajos y moderados. También puedes usar MyFreeTaxes.com gratis en línea."
      }
    ]
  },
  "community-aid": {
    esSlug: "ayuda-comunitaria",
    esH1: "Ayuda Comunitaria, Comidas de Verano y Alivio de Desastres en NC",
    esShort: "Ayuda Comunitaria",
    esSeoTitle: "Ayuda Comunitaria, Comidas de Verano y Desastres en NC",
    esSeoDesc: "Centros comunitarios, comidas de verano gratis para niños, servicios para adultos mayores, apoyo a veteranos y alivio por desastres en NC.",
    esIntro: "Encuentra centros comunitarios, programas de comidas de verano para niños, servicios para adultos mayores, apoyo a veteranos y asistencia por desastres en Carolina del Norte.",
    esFaqs: [
      {
        q: "¿Qué hago si no sé a qué programa califico en Carolina del Norte?",
        a: "Llama gratis al 2-1-1 las 24 horas (atención en español) para hablar con un especialista que te conectará con los programas adecuados en tu condado."
      }
    ]
  }
};

export const ES_NO_SSN_META = {
  slug: "sin-seguro-social",
  seoTitle: "Ayuda Sin Seguro Social en NC ({{noSsnCount}} Programas)",
  seoDesc: "{{noSsnCount}} programas gratis en NC sin Seguro Social: despensas de comida, WIC, clínicas comunitarias, pañales, refugios y apoyo para familias inmigrantes.",
  h1: "Ayuda gratuita para familias inmigrantes y sin Seguro Social en Carolina del Norte",
  intro: "Si tú o tu familia necesitan apoyo en Carolina del Norte y no tienen número de Seguro Social (SSN), existen miles de organizaciones confiables que atienden con respeto y sin exigir estatus migratorio. Aquí reunimos despensas de comida, oficinas de WIC, clínicas comunitarias con tarifa según ingresos (FQHC), bancos de pañales, ropa, refugios de emergencia y recursos para familias inmigrantes en los 100 condados. No necesitas crear cuenta ni compartir datos personales para buscar, y puedes llamar gratis al 2-1-1 las 24 horas en español.",
  faqs: [
    {
      q: "¿Qué programas de ayuda para indocumentados en Carolina del Norte NO piden Seguro Social?",
      a: "Miles de programas comunitarios y de salud en NC no requieren SSN ni estatus migratorio: la gran mayoría de las despensas de comida e iglesias, bancos de pañales, roperos comunitarios, refugios de emergencia y de violencia doméstica, oficinas de WIC (para embarazadas, madres posparto y niños menores de 5 años), centros de salud comunitarios (FQHC) con tarifas según ingresos, departamentos de salud del condado y Medicaid de Emergencia para emergencias médicas o parto."
    },
    {
      q: "¿Qué ayuda para familias inmigrantes existe si los hijos nacieron en Estados Unidos?",
      a: "Los padres sin Seguro Social pueden solicitar SNAP (estampillas de comida), NC Medicaid o subsidios de cuidado infantil únicamente a nombre de sus hijos ciudadanos estadounidenses o elegibles, actuando como 'padres no solicitantes' (non-applicant parents). Al solicitar solo para tus hijos en el DSS o en epass.nc.gov, no estás obligado a proporcionar tu propio SSN ni estatus migratorio."
    },
    {
      q: "¿Pedir comida gratis, WIC, clínicas comunitarias o beneficios para mis hijos afecta la carga pública (public charge)?",
      a: "No. Bajo las normas federales vigentes de carga pública, recibir despensas de comida, comidas escolares, WIC, atención médica en clínicas comunitarias (FQHC), Medicaid de Emergencia o beneficios de SNAP/Medicaid únicamente para tus hijos ciudadanos no se cuenta en tu contra. Si tienes dudas sobre un trámite migratorio específico, consulta con una organización de ayuda legal acreditada o llama al 2-1-1 para referencias confidenciales."
    },
    {
      q: "¿A quién puedo llamar gratis en español por una emergencia médica, refugio o violencia doméstica sin papeles en NC?",
      a: "Para referencias locales las 24 horas en español marca 2-1-1. Para crisis emocional llama o envía un texto al 988 y presiona 2. Si sufres violencia doméstica, llama gratis y de forma confidencial al 1-800-799-7233 (español disponible 24/7). En una emergencia médica grave o parto, acude al hospital y pregunta por Medicaid de Emergencia y ayuda financiera hospitalaria."
    }
  ]
};

export const SPECIAL_HUBS = [
  {
    slug: "nc-dss-social-services",
    filterKey: "dss",
    icon: "family",
    tone: "blue",
    shortTitle: "NC County DSS & Social Services",
    seoTitle: "NC County DSS & Social Services Directory ({{countyCount}} Counties)",
    seoDesc: "Phone numbers, addresses & hours for all {{countyCount}} NC County DSS offices — apply for SNAP, Medicaid, LIEAP, CIP, Work First & childcare vouchers.",
    h1: "North Carolina County DSS & Social Services Offices (All 100 Counties)",
    intro: "Every one of North Carolina's 100 counties operates a local Department of Social Services (DSS) or Health & Human Services (HHS) agency. Use this statewide directory to find verified phone numbers, street addresses, and office hours to apply for Food & Nutrition Services (SNAP), NC Medicaid, LIEAP and CIP utility assistance, Work First family cash aid, Subsidized Child Care Assistance, and adult or child protective services.",
    callout: "Skip the lobby wait: You can apply for SNAP, NC Medicaid, LIEAP, and CIP online anytime at NC ePASS (epass.nc.gov). Need your EBT balance or a replacement card? Call NC EBT Customer Service at 1-888-622-7328. For Medicaid questions, call the NC Medicaid Contact Center at 1-888-245-0179.",
    relatedGuideSlug: "nc-emergency-financial-assistance",
    faqs: [
      {
        q: "What is NC form DSS-8560 and where do I submit it?",
        a: "NC DSS-8560 is actually NCDHHS's official Food and Nutrition Services (FNS / SNAP) Caseworker Desk Reference Tool listing current income limits, deductions, and processing timelines — it is a reference sheet, not an application you have to submit. If you need to report a change in income or household size, the consumer form is DSS-8550 (Change Report Form). You can submit applications, change reports, and verification documents online at epass.nc.gov, by mail, or in person at your county DSS office listed below."
      },
      {
        q: "Can I apply for SNAP, Medicaid, or LIEAP online via NC ePASS without visiting a DSS branch?",
        a: "Yes. NC ePASS (epass.nc.gov) lets you submit new applications, upload verification documents, complete recertifications, and report changes for Food & Nutrition Services (SNAP), NC Medicaid, LIEAP winter heating assistance, and CIP crisis utility aid from your phone or computer. Most SNAP interviews can also be completed by phone."
      },
      {
        q: "Does NC DSS offer emergency housing, motel vouchers, or Work First cash aid?",
        a: "County DSS offices administer Work First Family Assistance and Work First Benefit Diversion / Emergency Assistance for eligible families with minor children facing a short-term financial crisis such as eviction or utility shutoff. Most DSS offices do not provide ongoing motel vouchers directly, though some counties administer limited general assistance or refer unhoused households to Coordinated Entry and local crisis ministries — call your county DSS or dial 2-1-1 to check what emergency funds are open today."
      },
      {
        q: "Can parents without a Social Security number apply at NC DSS for their U.S.-citizen children?",
        a: "Yes. Parents without an SSN can apply for SNAP, NC Medicaid, or childcare subsidies strictly on behalf of eligible U.S.-citizen children as 'non-applicant parents.' You only provide Social Security numbers for household members who are applying for benefits."
      }
    ],
    es: {
      slug: "servicios-sociales-dss",
      shortTitle: "Oficinas de DSS y Servicios Sociales",
      seoTitle: "Oficinas de DSS y Servicios Sociales en NC ({{countyCount}} Condados)",
      seoDesc: "Teléfonos, direcciones y horarios de las {{countyCount}} oficinas de DSS en NC para solicitar SNAP, Medicaid, LIEAP, CIP, Work First y guardería.",
      h1: "Oficinas de Servicios Sociales (DSS) en los 100 Condados de NC",
      intro: "Cada uno de los 100 condados de Carolina del Norte cuenta con una oficina local del Departamento de Servicios Sociales (DSS) o de Salud y Servicios Humanos (HHS). Aquí encontrarás teléfonos y direcciones verificadas para solicitar estampillas de comida (SNAP / FNS), NC Medicaid, ayuda de luz y calefacción (CIP y LIEAP), Work First y subsidios de cuidado infantil.",
      callout: "Ahorra tiempo desde tu teléfono: solicita SNAP, NC Medicaid, LIEAP y CIP en español en epass.nc.gov. Para tu tarjeta EBT llama al 1-888-622-7328; para NC Medicaid llama al 1-888-245-0179.",
      faqs: [
        {
          q: "¿Qué es el formulario DSS-8560 de Carolina del Norte y dónde se entrega?",
          a: "El documento DSS-8560 (y DSS-8560Sp en español) es la guía oficial de referencia que usan los trabajadores de casos del DSS para consultar límites de ingresos y deducciones de SNAP; no es una solicitud que debas entregar. Para reportar cambios en tu hogar se usa el formulario DSS-8550, y tanto solicitudes como documentos de verificación pueden entregarse en línea por epass.nc.gov, por correo o en persona en la oficina del DSS de tu condado."
        },
        {
          q: "¿Puedo solicitar SNAP, Medicaid o LIEAP en línea por ePASS sin ir a la oficina del DSS?",
          a: "Sí. En epass.nc.gov puedes enviar solicitudes nuevas, subir fotos de tus documentos, renovar beneficios y reportar cambios sin hacer fila en la oficina. Muchas entrevistas de SNAP también se realizan por teléfono con intérprete en español gratuito."
        },
        {
          q: "¿Ofrece el DSS ayuda de emergencia para renta, hoteles o dinero en efectivo (Work First)?",
          a: "Las oficinas de DSS administran Work First y Asistencia de Emergencia / Desvío de Beneficios para familias elegibles con hijos menores que enfrentan una crisis temporal de renta o servicios. La mayoría de los DSS no entregan vales de motel directamente, pero pueden referirte a fondos locales de crisis; llama también al 2-1-1 en español."
        },
        {
          q: "¿Puedo acudir al DSS para pedir ayuda para mis hijos ciudadanos si no tengo Seguro Social?",
          a: "Sí. Los padres sin SSN pueden solicitar SNAP, Medicaid o subsidio de guardería únicamente para sus hijos elegibles como padres no solicitantes, y tienen derecho a pedir un intérprete gratuito en español en cualquier oficina del DSS."
        }
      ]
    }
  },
  {
    slug: "nc-wic-offices",
    filterKey: "wic",
    icon: "baby",
    tone: "green",
    shortTitle: "NC WIC Offices & Formula",
    seoTitle: "NC WIC Offices Near Me — Free Formula, Food & Clinics",
    seoDesc: "Find your NC county WIC office phone & address across {{countyCount}} counties. Free groceries, infant formula & breastfeeding help — no SSN needed.",
    h1: "North Carolina WIC Offices — Free Baby Formula, Groceries & Nutrition",
    intro: "North Carolina's Special Supplemental Nutrition Program for Women, Infants, and Children (WIC) provides free nutritious groceries via an eWIC card, infant formula, breastfeeding peer counselors, and nutrition checkups for eligible pregnant women, postpartum mothers, infants, and children under age 5. Every NC county is served by a local WIC clinic — usually inside the County Public Health Department or a community health center — and WIC never requires a Social Security number.",
    callout: "Already on NC Medicaid, SNAP (Food & Nutrition Services), or Work First? You automatically meet WIC's income guidelines! Call your county WIC office below to schedule an intake visit, or dial 2-1-1 if you need emergency infant formula today.",
    relatedGuideSlug: "nc-snap-food-stamps-epass",
    faqs: [
      {
        q: "Does WIC help pay for daycare in North Carolina?",
        a: "No. WIC only provides nutritious groceries, infant formula, nutrition counseling, and breastfeeding support — it does not pay for childcare or daycare tuition. To get help paying for daycare in NC, see our [NC Daycare Vouchers & Childcare Subsidy Guide](/guides/nc-daycare-vouchers-childcare-subsidy) and apply for Subsidized Child Care Assistance through your county DSS, Smart Start, free NC Pre-K, or Head Start."
      },
      {
        q: "Where can I get emergency baby formula today in North Carolina?",
        a: "If you are completely out of infant formula today, call your county WIC clinic immediately and tell them you have an urgent infant formula need — clinics prioritize newborns and formula-dependent babies. You can also contact local diaper banks, pregnancy resource centers, community food pantries, your pediatrician's office for sample cans, or dial 2-1-1 for same-day local formula distribution."
      },
      {
        q: "Does NC WIC require a Social Security number or U.S. citizenship?",
        a: "No. North Carolina WIC does not require a Social Security number, green card, or proof of U.S. citizenship for parents or children, and receiving WIC does not count against you under federal public charge rules."
      },
      {
        q: "What should I bring to my first North Carolina WIC appointment?",
        a: "Bring a photo ID (driver's license, consular ID, work ID, or birth certificate), proof of NC address (utility bill, lease, or mail), proof of household income (recent pay stubs, or your NC Medicaid/SNAP card for automatic income qualification), and immunization or hospital birth records for your child."
      }
    ],
    es: {
      slug: "oficinas-wic",
      shortTitle: "Oficinas de WIC en NC",
      seoTitle: "Oficinas de WIC en NC — Fórmula, Comida Gratis y Clínicas",
      seoDesc: "Teléfonos y direcciones de oficinas WIC en {{countyCount}} condados de NC: comida nutritiva, fórmula infantil gratis y apoyo de lactancia sin SSN.",
      h1: "Oficinas de WIC en Carolina del Norte — Comida y Fórmula Gratis",
      intro: "El programa WIC de Carolina del Norte ofrece alimentos nutritivos gratis con tarjeta eWIC, fórmula infantil, asesoría de nutrición y apoyo de lactancia para mujeres embarazadas, madres posparto o en lactancia, bebés y niños menores de 5 años. Las oficinas de WIC atienden en los 100 condados de NC y NO piden Seguro Social ni estatus migratorio.",
      callout: "¿Ya tienes NC Medicaid, SNAP o Work First? Calificas automáticamente por ingresos para WIC. Llama a la oficina de WIC de tu condado para pedir cita, o marca al 2-1-1 si necesitas fórmula infantil hoy mismo.",
      faqs: [
        {
          q: "¿WIC ayuda a pagar la guardería (daycare) en Carolina del Norte?",
          a: "No. WIC únicamente cubre alimentos nutritivos, fórmula infantil, chequeos de nutrición y apoyo de lactancia; no paga guarderías. Para pedir ayuda de cuidado infantil en NC, solicita el Subsidio de Cuidado Infantil en el DSS de tu condado, Smart Start, NC Pre-K gratis o Head Start."
        },
        {
          q: "¿Dónde puedo conseguir fórmula infantil de emergencia hoy en Carolina del Norte?",
          a: "Llama de inmediato a la oficina de WIC de tu condado e indica que es una urgencia de fórmula para un bebé. También puedes acudir a bancos de pañales locales, centros de recursos familiares, centros de embarazo, pedir muestras al pediatra o llamar gratis al 2-1-1."
        },
        {
          q: "¿Pide WIC número de Seguro Social o afecta la carga pública (public charge)?",
          a: "No. WIC en Carolina del Norte no exige número de Seguro Social ni estatus migratorio, y recibir WIC no cuenta como carga pública."
        },
        {
          q: "¿Qué documentos debo llevar a mi cita de WIC en NC?",
          a: "Lleva una identificación (licencia, matrícula consular o identificación escolar/laboral), comprobante de domicilio en NC (factura o correo a tu nombre), comprobante de ingresos (o tarjeta de Medicaid/SNAP si ya la tienes) y registro de nacimiento o vacunas del bebé."
        }
      ]
    }
  },
  {
    slug: "free-tax-prep-vita",
    filterKey: "vita",
    icon: "tax",
    tone: "amber",
    shortTitle: "Free Tax Prep (VITA & Senior)",
    seoTitle: "Free Tax Prep in NC (2027): IRS VITA & Senior Tax-Aide",
    seoDesc: "File 2026 federal & NC taxes 100% free in 2027. Browse {{totalCount}} verified IRS VITA & AARP Tax-Aide sites across {{countyCount}} counties + MyFreeTaxes.",
    h1: "Free Tax Preparation in North Carolina (2027) — VITA & AARP Tax-Aide",
    intro: "Do not lose hundreds of dollars to paid tax-prep chains or refund-advance fees. During the 2027 filing season (for 2026 tax returns), IRS-certified volunteers at Volunteer Income Tax Assistance (VITA) and AARP Foundation Tax-Aide sites across North Carolina prepare and e-file both federal and NC state tax returns 100% free — including Earned Income Tax Credit (EITC) and Child Tax Credit claims.",
    callout: "Prefer to file from home? File 2026 federal and NC state taxes 100% free online via United Way's MyFreeTaxes.com (self-file) or upload your forms to IRS-certified volunteers at GetYourRefund.org. Dial 2-1-1 for local NC VITA & Tax-Aide appointment openings.",
    relatedGuideSlug: "nc-emergency-financial-assistance",
    faqs: [
      {
        q: "How do seniors find 2027 free senior tax prep near me and AARP Tax-Aide appointments in NC?",
        a: "AARP Foundation Tax-Aide (part of the IRS Tax Counseling for the Elderly program) offers free federal and NC state tax preparation with special expertise in retirement income, Social Security, and pensions. It focuses on taxpayers age 50+ (especially seniors 60+), requires no AARP membership, and has no strict income cap. Browse local library, community center, and senior center Tax-Aide locations below or dial 2-1-1 to check 2027 appointment scheduling."
      },
      {
        q: "What is the IRS VITA income limit and what documents should I bring (including ITIN, W-2, and 1095-A)?",
        a: "IRS VITA generally serves households earning around the federal EITC upper limit (typically in the mid-to-upper $60,000s or around $70,000 depending on the local site), along with people with disabilities and limited-English-speaking taxpayers. Bring: government photo ID; Social Security cards or official ITIN letters for everyone on the return; all W-2s, 1099s, and SSA-1099s; Form 1095-A if you had Health Insurance Marketplace coverage; childcare provider EIN and amounts paid; last year's tax return; and bank routing/account numbers for fast direct deposit."
      },
      {
        q: "How can I file my 2026 federal and NC taxes 100% free online in 2027?",
        a: "Two trusted nonprofit portals let eligible NC residents file federal and North Carolina state returns completely free with zero surprise upsells: MyFreeTaxes.com (backed by United Way for guided self-filing) and GetYourRefund.org (backed by Code for America, connecting you online with IRS-certified VITA volunteers who prepare and review your return)."
      },
      {
        q: "Can taxpayers with an ITIN get free tax preparation at NC VITA sites?",
        a: "Yes. Many North Carolina VITA locations prepare federal and NC returns for ITIN holders and mixed-status households, and several sites offer Spanish-speaking preparers or translation support. Call the local site ahead to confirm ITIN and language services before your appointment."
      }
    ]
  },
  {
    slug: "free-dental-clinics",
    filterKey: "dental",
    icon: "health",
    tone: "teal",
    shortTitle: "Free & Low-Cost Dental Clinics",
    seoTitle: "Free & Low-Cost Dental Clinics in NC ({{totalCount}} Clinics)",
    seoDesc: "{{totalCount}} free & sliding-scale dental clinics across {{countyCount}} NC counties: safety-net clinics, FQHCs, UNC & ECU dental schools & Medicaid.",
    h1: "Free & Low-Cost Dental Clinics in North Carolina",
    intro: "Finding affordable dental care without private insurance can feel overwhelming, especially with a toothache or infection. Our directory brings together {{totalCount}} verified free, charitable, and sliding-scale dental clinics spanning {{countyCount}} North Carolina counties — including NCAFCC free dental clinics, Federally Qualified Health Centers (FQHCs), county public health dental programs, UNC and ECU dental school clinics, and safety-net providers that accept NC Medicaid.",
    callout: "Severe facial swelling, fever, or trouble swallowing from a dental infection is a medical emergency — go to an emergency room immediately. For urgent extractions, cleanings, or fillings, call safety-net clinics below early in the morning to ask about same-week emergency slots, or dial 2-1-1.",
    relatedGuideSlug: "nc-free-medical-dental-medicaid",
    faqs: [
      {
        q: "Where can I get a free or low-cost emergency tooth extraction in North Carolina?",
        a: "Start with safety-net dental clinics and Federally Qualified Health Centers (FQHCs) in your county directory below — FQHCs charge on a sliding fee scale based on income and do not require insurance or an SSN. Also check NCAFCC free clinics, county health department dental clinics, UNC or ECU dental urgent-care clinics, and dial 2-1-1 for clinics holding emergency extraction walk-in hours."
      },
      {
        q: "How do the UNC and ECU dental school clinics work for low-cost care?",
        a: "Both UNC Adams School of Dentistry (Chapel Hill) and ECU School of Dental Medicine (Greenville plus 8 Community Service Learning Centers in underserved rural communities across NC) provide high-quality preventive, restorative, and emergency dental care performed by dental students or residents under faculty dentist supervision at significantly reduced fees."
      },
      {
        q: "What is NC Missions of Mercy (NC MOM) and who can go?",
        a: "NC Missions of Mercy (NC MOM) operates periodic free portable weekend dental clinics across North Carolina staffed by volunteer dentists and hygienists. Services typically include exams, cleanings, fillings, and extractions at $0 cost on a first-come, first-served basis for adults regardless of income or insurance. Check local schedules or call 2-1-1 for upcoming clinic dates."
      },
      {
        q: "Does NC Medicaid cover adult dental care?",
        a: "Yes. NC Medicaid covers preventive and emergency adult dental care — including exams, X-rays, cleanings, fillings, extractions, and dentures — through participating Medicaid dental providers. Call the NC Medicaid Contact Center at 1-888-245-0179 or check your health plan directory, and ask local FQHCs and county clinics listed here if they are accepting new Medicaid patients."
      }
    ]
  }
];

export const NC_GUIDES = [
  {
    slug: "nc-utility-bill-help-lieap-cip",
    datePublished: "2026-12-20",
    bucket: "Utilities",
    filterKey: "bucket",
    esSlug: "guia-facturas-luz-gas-lieap-cip",
    title: "NC Electric, Gas & Water Bill Help: LIEAP & CIP Guide",
    h1: "How to get electric, gas, and water bill help in North Carolina",
    description: "Step-by-step NC utility bill help: Crisis Intervention Program (CIP) for shutoff notices, LIEAP winter heating aid, utility funds & crisis ministries.",
    eyebrow: "North Carolina Action Guide · Utility Shutoff & Energy Aid",
    intro: "If you have a disconnect notice or are behind on your electric, natural gas, propane, or water bill in North Carolina, multiple statewide and local programs can pay your utility provider directly.",
    callout: "Have a shutoff notice right now? Call your utility provider first to ask for a 10–14 day payment or pending-assistance hold, then contact your county Department of Social Services (DSS) for Crisis Intervention Program (CIP) funds and dial 2-1-1 for local crisis ministries.",
    steps: [
      {
        title: "Apply for Crisis Intervention Program (CIP) — Open Year-Round",
        body: "CIP helps eligible NC households facing a heating or cooling disconnect notice or an empty propane/fuel tank. Apply online anytime at NC ePASS (epass.nc.gov) or in person at your county DSS office. Approved payments go directly to your utility company."
      },
      {
        title: "Apply for LIEAP (Low Income Energy Assistance Program) in Winter",
        body: "LIEAP provides a one-time annual vendor payment toward heating bills — typically opening in December for households with a senior age 60+ or a person receiving disability services, and opening in January for all eligible households through March 31 or until funds run out."
      },
      {
        title: "Ask Your Utility Company About Hardship Funds & Payment Plans",
        body: "Duke Energy (Share the Warmth / Helping Hand), Dominion Energy (EnergyShare), Piedmont Natural Gas, and NC electric co-ops partner with local agencies such as Salvation Army and Crisis Assistance Ministry to pay past-due balances and offer budget billing."
      },
      {
        title: "Combine Local Crisis Ministries & Community Action Agencies",
        body: "Even if you already used CIP this fiscal year — or if your past-due bill is for water — local churches, St. Vincent de Paul, Salvation Army, and Community Action Agencies often provide emergency pledges toward disconnect notices."
      },
      {
        title: "Lower Future Bills with Weatherization (WAP) & Lifeline",
        body: "NC's Weatherization Assistance Program (WAP) provides free insulation, air sealing, and heating/cooling repairs for income-eligible renters (with landlord permission) and homeowners. The federal Lifeline program also discounts monthly phone or internet service."
      }
    ],
    bringList: [
      "Copy of your current utility bill or disconnect/shutoff notice showing account number and past-due amount",
      "Photo ID (driver's license, state ID, or other accepted ID)",
      "Proof of household income from the last 30 days (pay stubs, SSI/SSDI letter, or zero-income statement)",
      "Names and dates of birth for everyone in the household (note: local churches and crisis ministries often do not require an SSN)"
    ],
    faqs: [
      {
        q: "How much does NC CIP pay toward an electric or gas bill?",
        a: "NC's Crisis Intervention Program (CIP) can provide up to $600 per state fiscal year (July 1 – June 30) per eligible household to prevent or restore a heating or cooling disconnection."
      },
      {
        q: "Can I get help with a past-due water bill in North Carolina?",
        a: "CIP and LIEAP cover heating and cooling utilities (electric, natural gas, propane, oil, wood), not water. For past-due water bills, contact local crisis ministries, Salvation Army, St. Vincent de Paul, Community Action Agencies, and city/county utility assistance funds listed in your county directory or via 2-1-1."
      },
      {
        q: "Where do I apply for LIEAP and CIP online in North Carolina?",
        a: "Apply online anytime at epass.nc.gov, by phone, or in person at your county Department of Social Services (DSS) office."
      },
      {
        q: "What if someone in my home relies on medical equipment and faces a power shutoff?",
        a: "Call your electric utility immediately and ask about a Medical Certification / Life-Support hold — most NC utilities temporarily delay disconnection when a doctor certifies serious medical risk, giving you time to secure CIP and crisis-ministry pledges."
      }
    ]
  },
  {
    slug: "nc-snap-food-stamps-epass",
    datePublished: "2026-12-20",
    bucket: "Food & Meals",
    filterKey: "bucket",
    relatedHubSlug: "nc-wic-offices",
    title: "NC Food Stamps (SNAP), WIC & Emergency Food Guide",
    h1: "How to get emergency food, SNAP, and WIC in North Carolina",
    description: "Get free groceries today in NC, apply for Food Stamps (SNAP / FNS) on NC ePASS, request 7-day expedited SNAP, find WIC offices & summer meals.",
    eyebrow: "North Carolina Action Guide · Food & Nutrition Benefits",
    intro: "Need groceries today or ongoing monthly food benefits in North Carolina? Combine same-day local food pantries with NC Food & Nutrition Services (SNAP), WIC, and free school or summer meal programs.",
    callout: "Need food today? You do not have to wait for SNAP approval. Visit a local food pantry in your county directory (most require no SSN and no income paperwork) or dial 2-1-1 for same-day mobile markets and hot meals. For NC EBT card support, call 1-888-622-7328.",
    steps: [
      {
        title: "Get Same-Day Groceries from Local Food Pantries",
        body: "NC Resources lists thousands of verified food pantries, church food closets, and mobile markets across all 100 NC counties. Call before visiting to confirm distribution days and hours."
      },
      {
        title: "Apply for NC SNAP (Food & Nutrition Services) on NC ePASS",
        body: "Apply online in 15–20 minutes at epass.nc.gov or at your county DSS office. Even submitting just your name, address, and signature locks in your official application date so benefits can be prorated from that day."
      },
      {
        title: "Ask About Expedited (7-Day Emergency) SNAP",
        body: "If your household has very low monthly income and cash on hand — or if your monthly rent and utilities exceed your combined monthly income and liquid resources — NC DSS must screen you for Expedited SNAP and issue emergency EBT benefits within 7 calendar days."
      },
      {
        title: "Apply for WIC (Pregnant Women, New Moms & Kids Under 5)",
        body: "Contact your [county WIC office](/help/nc-wic-offices) for free healthy groceries, infant formula, and breastfeeding support. WIC has higher income limits than SNAP, auto-qualifies NC Medicaid/SNAP households, and does not require a Social Security number."
      },
      {
        title: "Use Free Summer Meals, SUN Bucks & Senior Food Boxes",
        body: "Children 18 and under can eat free all summer through SummerMeals4NCKids (text FOOD or COMIDA to 304-304), and eligible school-age families receive SUN Bucks grocery benefits. Seniors 60+ can ask their county senior center about Meals on Wheels, CSFP food boxes, and farmers' market vouchers."
      }
    ],
    bringList: [
      "For local food pantries: usually just a photo ID or piece of mail showing your county (many require nothing at all)",
      "For SNAP / ePASS: proof of identity, NC residency, last 30 days of pay stubs or benefit letters, and monthly rent/utility bills",
      "For WIC: photo ID, proof of NC address, proof of income (or Medicaid/SNAP card), and child's birth or immunization record"
    ],
    faqs: [
      {
        q: "How fast can I get emergency Food Stamps (SNAP) in North Carolina?",
        a: "Eligible households with very low income/resources or monthly rent and utilities exceeding income qualify for Expedited SNAP and receive their EBT benefits within 7 calendar days of applying."
      },
      {
        q: "Can my U.S.-citizen children get SNAP or WIC if I don't have an SSN?",
        a: "Yes. Parents without an SSN can apply for SNAP strictly on behalf of eligible U.S.-citizen children as non-applicant parents, and WIC is open to pregnant women, postpartum mothers, and children under 5 regardless of SSN or immigration status."
      },
      {
        q: "How do I check my NC EBT balance or replace a lost EBT card?",
        a: "Call NC EBT Customer Service 24/7 at 1-888-622-7328 to check your Food & Nutrition Services balance, report a lost or stolen card, lock your card, or request a replacement."
      }
    ]
  },
  {
    slug: "nc-eviction-and-rent-help",
    datePublished: "2026-12-20",
    bucket: "Rent / Housing Assistance",
    filterKey: "bucket",
    esSlug: "guia-renta-vivienda-desalojo",
    title: "NC Emergency Rent Help, Eviction Defense & Section 8 Guide",
    h1: "Emergency rent assistance and eviction help in North Carolina",
    description: "Find emergency rent aid, security deposit grants, free eviction defense (Legal Aid of NC) & tips to get Section 8 or low-income housing faster in NC.",
    eyebrow: "North Carolina Action Guide · Rent, Deposits & Eviction Prevention",
    intro: "Falling behind on rent, needing a move-in deposit, or holding a Summary Ejectment court summons in North Carolina is stressful, but acting early unlocks far more help — emergency charity pledges and free legal defense work best before a court judgment.",
    callout: "Received an eviction summons (Summary Ejectment)? Never skip your court date. Call Legal Aid of North Carolina right away at 1-866-219-5262 (free civil legal help statewide) and dial 2-1-1 for currently funded rent-assistance agencies in your county.",
    steps: [
      {
        title: "Communicate with Your Landlord in Writing Right Away",
        body: "Ask for a written payment plan or a short extension while you gather agency pledges. Almost all NC rent-assistance nonprofits pay the landlord directly and require a signed W-9 and past-due ledger."
      },
      {
        title: "Stack Pledges from Local Crisis Ministries & Community Action Agencies",
        body: "Salvation Army, St. Vincent de Paul, Catholic Charities, county crisis ministries, and Community Action Agencies provide emergency rent grants. When one charity caps its grant, ask whether they coordinate pledges with 2–3 partner agencies to cover the full balance."
      },
      {
        title: "Call Legal Aid of North Carolina for Eviction Defense",
        body: "Legal Aid of North Carolina (1-866-219-5262 / legalaidnc.org) offers free attorneys, eviction clinics, and tenant rights help across all 100 counties. Remember: in NC, a landlord can never legally lock you out or shut off utilities without a court order."
      },
      {
        title: "Tap Veterans, Family & Rapid Re-Housing Funds",
        body: "Veterans facing eviction or needing a security deposit may qualify for rapid SSVF grants (call NC4VETS at 1-844-624-8387). Families with minor children can ask county DSS about Work First Emergency Assistance or Benefit Diversion."
      },
      {
        title: "Apply to Multiple Housing Authorities & Income-Restricted Apartments",
        body: "Apply to city and county Housing Authorities in several NC counties at once for Housing Choice Vouchers (Section 8) and public housing — and ask directly at Project-Based Voucher (PBV) and Low-Income Housing Tax Credit (LIHTC) apartment communities, which often open faster than tenant-based voucher lists."
      }
    ],
    bringList: [
      "Signed lease agreement plus landlord's name, phone number, and willingness to sign a W-9",
      "Past-due rent ledger, 10-day demand notice, or Summary Ejectment court summons",
      "Photo ID and proof of household income or recent hardship (job loss, medical crisis, reduced hours)"
    ],
    faqs: [
      {
        q: "Can a landlord in North Carolina lock me out or shut off utilities without going to court?",
        a: "No. Self-help evictions (changing locks, removing doors, or shutting off power/water) are illegal in North Carolina. A landlord must file Summary Ejectment in small claims court, win a judgment, wait out the appeal period, and have the county sheriff execute a writ of possession."
      },
      {
        q: "Where can I get security deposit assistance or move-in help in North Carolina?",
        a: "Security deposit grants are most often available through local Rapid Re-Housing programs (accessed via 2-1-1 / Coordinated Entry for people experiencing homelessness), SSVF for eligible veterans (1-844-624-8387), Work First Emergency Assistance/Benefit Diversion at county DSS for families with children, Community Action Agencies, and faith-based crisis ministries like Salvation Army and St. Vincent de Paul."
      },
      {
        q: "How can I get low-income housing or Section 8 faster in North Carolina?",
        a: "Do not rely on a single waitlist: apply to multiple city and county Housing Authorities across neighboring NC counties, apply directly to Project-Based Voucher (PBV) and affordable LIHTC apartment complexes (which maintain shorter property-level lists), ask each Housing Authority if you qualify for local priority preferences (homelessness, domestic violence, disability, veteran, or local residency), and always update your mailing address and phone number immediately so you never miss a waitlist letter."
      }
    ]
  },
  {
    slug: "nc-free-medical-dental-medicaid",
    datePublished: "2026-12-20",
    bucket: "Healthcare / Medicaid",
    filterKey: "bucket",
    relatedHubSlug: "free-dental-clinics",
    title: "Free Medical Clinics, Dental Care & NC Medicaid Guide",
    h1: "Free medical clinics, low-cost dental, and Medicaid in NC",
    description: "Get free doctor visits, expanded NC Medicaid, NC MedAssist free prescriptions, low-cost dental clinics, Guilford Orange Card, HOP & MFP in NC.",
    eyebrow: "North Carolina Action Guide · Healthcare, Dental & Prescriptions",
    intro: "You can access primary care, prescriptions, dental treatment, and specialty care in North Carolina even without private health insurance. Between expanded NC Medicaid, free charitable clinics, sliding-scale FQHCs, and NC MedAssist, every county has affordable options.",
    callout: "Need free prescription medicine? Call NC MedAssist at 1-866-331-1348 — they mail free prescriptions to eligible uninsured NC residents in all 100 counties and host free OTC medicine giveaways. For NC Medicaid help, call 1-888-245-0179.",
    steps: [
      {
        title: "Check Eligibility for Expanded NC Medicaid",
        body: "North Carolina expanded Medicaid to cover eligible adults ages 19–64 earning up to 138% of the Federal Poverty Level. Apply anytime online at epass.nc.gov, through your county DSS office, or get help from the NC Medicaid Contact Center (1-888-245-0179)."
      },
      {
        title: "Visit a Free Charitable Clinic or Sliding-Scale FQHC",
        body: "North Carolina has dozens of Free & Charitable Clinics (NCAFCC) that charge $0 for uninsured residents, plus Federally Qualified Health Centers (FQHCs) providing primary care, labs, and behavioral health on an income-based sliding fee scale regardless of insurance or immigration status."
      },
      {
        title: "Use Your County Public Health Department",
        body: "Every NC county health department offers low-cost or free immunizations, STI/HIV testing, prenatal care, family planning, WIC, and child health checkups."
      },
      {
        title: "Find Free or Low-Cost Dental Care",
        body: "Browse our [NC Free & Low-Cost Dental Clinics hub](/help/free-dental-clinics) for {{dentalCount}} safety-net dental clinics across {{dentalCounties}} NC counties, FQHCs, county dental clinics, UNC and ECU dental schools, and NC Missions of Mercy (NC MOM) free dental weekends."
      },
      {
        title: "Get Free Prescriptions via NC MedAssist & Hospital Charity Care",
        body: "Uninsured NC residents who meet income guidelines can receive free mail-order prescriptions through NC MedAssist (1-866-331-1348). If you receive a hospital bill you cannot pay, always ask the hospital billing department for its Financial Assistance / Charity Care application."
      }
    ],
    bringList: [
      "Photo ID (many free clinics and FQHCs accept driver's license, state ID, consular ID, or work/school ID)",
      "Proof of NC county residence (utility bill, lease, or mail)",
      "Proof of household income (last 30 days of pay stubs or self-attestation letter) for sliding-scale discounts",
      "Complete list of current medications, dosages, and any prior diagnosis records"
    ],
    faqs: [
      {
        q: "Can I visit a community health center (FQHC) in NC without insurance or an SSN?",
        a: "Yes. Federally Qualified Health Centers (FQHCs) care for patients regardless of insurance status, ability to pay, or Social Security number, charging on a sliding-fee scale based on household income."
      },
      {
        q: "Does NC Medicaid cover dental care for adults?",
        a: "Yes. NC Medicaid covers routine and emergency adult dental services — including exams, cleanings, fillings, extractions, and dentures — through participating Medicaid dental providers."
      },
      {
        q: "What is Guilford County's Orange Card for uninsured residents in Greensboro and High Point?",
        a: "The Orange Card is a countywide healthcare safety-net program administered by Guilford Community Care Network (guilfordccn.org) for uninsured, low-income Guilford County adults (ages 19–64) in Greensboro, High Point, and surrounding communities. Enrolled members receive a primary care medical home, coordinated specialty care referrals, and access to the Guilford Dental Access Program; cards are renewed every 6 months through GCCN or Guilford County DSS offices."
      },
      {
        q: "What is the NC Medicaid Healthy Opportunities Pilots (HOP) program?",
        a: "Healthy Opportunities Pilots (HOP) is North Carolina's Medicaid Managed Care initiative in 33 counties across three pilot regions addressing health-related non-medical needs. After state funding paused in July 2025, NCDHHS announced a streamlined 2027 relaunch focused on home-delivered healthy food boxes for eligible NC Medicaid Managed Care members in those pilot regions who have qualifying conditions (pregnancy, diabetes, or cardiovascular disease). Ask your Medicaid health plan care manager or call 1-888-245-0179 to check current eligibility."
      },
      {
        q: "What is North Carolina's Money Follows the Person (MFP) program?",
        a: "Money Follows the Person (MFP) is a federally funded NC Medicaid program that helps eligible Medicaid members living in a nursing home, hospital, or intermediate care facility move voluntarily back into their own home, a family home, or a small community setting. MFP provides transition coordination, priority access to home- and community-based Medicaid services, and start-up transition funding for costs like security deposits and basic household furnishings. Visit medicaid.ncdhhs.gov or call 1-888-245-0179 to inquire."
      }
    ]
  },
  {
    slug: "nc-emergency-shelter-and-housing",
    datePublished: "2026-12-20",
    bucket: "Shelter",
    filterKey: "bucket",
    title: "How to Find an Emergency Homeless Shelter Tonight in NC",
    h1: "How to find an emergency shelter bed tonight in North Carolina",
    description: "Find an open emergency homeless shelter, 24-hour intake line, men's or family shelter, or confidential domestic violence shelter tonight in NC.",
    eyebrow: "North Carolina Action Guide · Emergency Shelter & Crisis Housing",
    intro: "If you or your family have nowhere safe to sleep tonight in North Carolina, start with Coordinated Entry and 2-1-1 before traveling across town so you know which shelters have open beds and exact check-in times.",
    callout: "Immediate 24/7 crisis lines (free, confidential): Dial 2-1-1 for open shelter beds & Coordinated Entry · Domestic Violence Hotline: 1-800-799-7233 · Veterans Homeless Hotline: 1-877-424-3838 · Mental Health Crisis: 988.",
    steps: [
      {
        title: "Call 2-1-1 or Your County's Coordinated Entry Line First",
        body: "Most NC counties route emergency shelter beds, motel overflow, and rapid re-housing through a single Coordinated Entry helpline. Dial 2-1-1 anytime (English & Spanish) to get tonight's intake number and open bed availability."
      },
      {
        title: "Know the Difference Between Men's, Women's, Family & Youth Shelters",
        body: "Many NC cities run separate facilities for single men, single women, families with minor children, and unaccompanied youth (under 24), plus White Flag / Code Purple cold-weather overflow shelters when temperatures drop."
      },
      {
        title: "Domestic Violence Survivors: Use Confidential Shelter Hotlines",
        body: "For safety, domestic violence shelters do not publish street addresses. Call the 24/7 National Domestic Violence Hotline at 1-800-799-7233 (or visit nccadv.org) for immediate confidential shelter placement in your NC county."
      },
      {
        title: "Families with School-Age Kids: Call Your School's McKinney-Vento Liaison",
        body: "Every NC public school district has a McKinney-Vento homeless education liaison who can provide immediate school transportation, free meals, supplies, and referrals to family shelter funds — even if you are doubled up or staying in a motel."
      },
      {
        title: "Veterans: Call the 24/7 VA Homeless Hotline (1-877-424-3838)",
        body: "Veterans and their families have access to dedicated emergency housing, transitional shelter, hotel vouchers, and SSVF rapid re-housing across all 100 NC counties."
      }
    ],
    bringList: [
      "Any photo ID you have (most emergency shelters will not turn people away for lacking ID, especially in severe weather)",
      "Essential medications and any medical or disability documentation",
      "Important documents (birth certificates, DSS/EBT/Medicaid cards) kept together in a waterproof bag"
    ],
    faqs: [
      {
        q: "How do 24-hour shelter intake and men's or family shelter check-ins work in NC?",
        a: "Most NC overnight shelters for single men and women check guests in during set afternoon or early-evening windows (often between 4:00 PM and 7:00 PM) and rarely allow walk-in entry late at night except during cold-weather emergencies. Family shelters almost always require a phone screening through Coordinated Entry or 2-1-1 first. If you need help after hours, call 2-1-1 (available 24/7) to find open overflow beds, crisis lines, or morning check-in times."
      },
      {
        q: "Do North Carolina homeless shelters require a Social Security number?",
        a: "Most emergency overnight shelters and domestic violence shelters do not require a Social Security number to stay. Call ahead or dial 2-1-1 to confirm intake rules."
      },
      {
        q: "What if shelters in my NC county are full tonight?",
        a: "Ask 2-1-1 about shelters in neighboring counties, Salvation Army emergency lodging, church motel-voucher ministries, hospital/crisis respite centers if you are in medical or mental health crisis, and cold-weather overflow sites."
      }
    ]
  },
  {
    slug: "nc-emergency-financial-assistance",
    datePublished: "2026-12-28",
    bucket: "Tax & Financial Help",
    filterKey: "financial",
    esSlug: "guia-ayuda-economica-emergencia",
    relatedHubSlug: "nc-dss-social-services",
    title: "NC Emergency Financial Assistance & Cash Aid Guide",
    h1: "How to get emergency financial assistance in North Carolina",
    description: "Find real NC emergency financial aid: Work First cash aid & Benefit Diversion, Community Action Agencies, crisis ministries & how to avoid loan scams.",
    eyebrow: "North Carolina Action Guide · Emergency Cash & Crisis Grants",
    intro: "When an unexpected layoff, car breakdown, medical bill, or eviction notice hits, real emergency financial help in North Carolina usually comes as direct payments to landlords or utilities — plus targeted cash aid for families with children. Follow these verified steps and protect yourself from predatory loan scams.",
    callout: "Warning against phone loan scams: Legitimate NC government programs (DSS, 2-1-1, Work First) and charities NEVER charge an upfront fee, ask for gift cards, or pressure you into 'loan assistance by phone.' Start with 2-1-1, your [county DSS](/help/nc-dss-social-services), and local crisis ministries.",
    steps: [
      {
        title: "Families with Children: Ask County DSS About Work First & Benefit Diversion",
        body: "Through your county DSS office, eligible NC families with minor children facing a temporary crisis may qualify for Work First Emergency Assistance or Work First Benefit Diversion — a short-term lump-sum payment designed to stabilize housing, utilities, car repairs, or work expenses so a family does not need ongoing monthly cash assistance."
      },
      {
        title: "Contact Your Local Community Action Agency (CAA)",
        body: "North Carolina's network of Community Action Agencies administers Community Services Block Grant (CSBG) funds across all 100 counties for emergency rent, utility shutoffs, work-related transportation, and long-term family self-sufficiency coaching."
      },
      {
        title: "Reach Out to Crisis Ministries, Salvation Army, St. Vincent de Paul & Red Cross",
        body: "Local faith-based crisis centers, Salvation Army Corps, Catholic Charities, and St. Vincent de Paul conferences offer direct emergency bill pledges — and if you suffered a house fire or storm disaster, the American Red Cross provides immediate disaster financial assistance."
      },
      {
        title: "Claim Full Tax Refunds Free with VITA & MyFreeTaxes",
        body: "Do not surrender part of your tax refund to paid preparers or high-fee refund loans. Use [free IRS VITA clinics](/help/free-tax-prep-vita) or MyFreeTaxes.com to claim 100% of your Earned Income Tax Credit (EITC) and Child Tax Credit."
      },
      {
        title: "Watch Out for Predatory 'Loan Assistance by Phone' & Advance-Fee Scams",
        body: "Scammers target people searching for emergency cash by promising guaranteed 'government grants' or 'instant loan assistance by phone' in exchange for an upfront processing fee, bank login, or prepaid gift card. Hang up immediately — real NC assistance agencies never charge a fee to apply, and North Carolina law strictly restricts payday lending."
      }
    ],
    bringList: [
      "Photo ID and proof of NC county residence",
      "Documentation of the financial emergency (eviction notice, shutoff notice, repair estimate, or layoff notice)",
      "Last 30 days of household income (pay stubs, unemployment statement, SSI/SSDI letter, or zero-income statement)",
      "Vendor contact info (landlord or utility account number) so agencies can issue a direct payment"
    ],
    faqs: [
      {
        q: "Can I get emergency cash assistance in North Carolina if I don't have children?",
        a: "Work First cash assistance and Benefit Diversion are limited to eligible households with minor children (or a pregnant woman in some cases). Single adults and childless couples should check CIP/LIEAP utility aid at DSS, local Community Action Agencies, Salvation Army, St. Vincent de Paul, SSVF (if you are a veteran, call 1-844-624-8387), and dial 2-1-1 for currently funded county crisis ministries."
      },
      {
        q: "How do I spot a fake emergency grant or 'loan assistance by phone' scam?",
        a: "Major red flags include anyone calling or texting out of the blue offering a 'free federal grant,' guaranteeing approval with no credit check if you pay an upfront fee, requesting payment via gift cards, Zelle, Cash App, or wire transfer, or asking for your online banking password. Legitimate NC DSS and 2-1-1 programs are always 100% free to apply."
      },
      {
        q: "Will emergency assistance pay me directly or pay my bill?",
        a: "Most NC crisis ministries, Community Action Agencies, and utility programs (CIP/LIEAP) send checks or electronic pledges directly to your landlord, utility company, or repair shop rather than handing out cash. Ask your landlord or vendor if they will accept a nonprofit pledge and sign a W-9."
      }
    ]
  },
  {
    slug: "nc-free-furniture-and-beds",
    datePublished: "2026-12-28",
    bucket: "Household Goods",
    filterKey: "furniture",
    relatedHubSlug: "household-goods",
    title: "How to Get Free Furniture, Kids' Beds & Mattresses in NC",
    h1: "How to get free furniture, beds, and mattresses in North Carolina",
    description: "Find free beds for kids (Sleep in Heavenly Peace), NC furniture banks in Raleigh, Charlotte & Greensboro, referral vouchers & Habitat ReStores.",
    eyebrow: "North Carolina Action Guide · Free Beds & Furniture Banks",
    intro: "Moving into an empty apartment after homelessness, a house fire, domestic violence, or financial hardship is tough when you have nowhere to sit or sleep. North Carolina has dedicated free kids' bed builders, regional furniture banks, and thrift voucher programs to help furnish your home.",
    callout: "Need a free bed for a child ages 3–17? Sleep in Heavenly Peace has roughly 25 volunteer chapters across North Carolina that build, deliver, and assemble free twin or bunk beds with new mattresses and bedding — apply at shpbeds.org or dial 2-1-1 for local furniture banks.",
    steps: [
      {
        title: "Apply for a Free Child's Bed Through Sleep in Heavenly Peace (NC Chapters)",
        body: "Sleep in Heavenly Peace (SHP) builds and delivers brand-new twin and bunk beds — complete with new mattress, pillow, and sheets — completely free for kids ages 3–17 who do not have a bed of their own. Check shpbeds.org to see if one of NC's ~25 chapters serves your ZIP code."
      },
      {
        title: "Check Major NC Regional Furniture Banks",
        body: "North Carolina is home to major nonprofit furniture banks including The Green Chair Project (Raleigh / Wake County), Beds for Kids and Furnish For Good (Charlotte / Mecklenburg County), and the Furniture Bank for Greensboro (Guilford County), plus regional church furniture ministries statewide."
      },
      {
        title: "Get a Partner-Agency Referral or Thrift Store Voucher",
        body: "Most NC furniture banks require a quick referral from a partner agency rather than walk-in requests. Ask your child's school counselor or McKinney-Vento liaison, county DSS social worker, housing case manager, domestic violence advocate, or church outreach office to submit a referral — or ask Salvation Army for an emergency furniture/household voucher."
      },
      {
        title: "Shop Habitat for Humanity ReStores & Community Free Groups",
        body: "Habitat ReStores across NC sell gently used sofas, tables, dressers, and appliances at deep discounts (and some accept partner vouchers). Local Buy Nothing groups, church benevolence closets, and neighborhood mutual-aid pages also frequently give away clean furniture."
      },
      {
        title: "Need a Safe Infant Crib or Pack 'n Play?",
        body: "Never put a newborn in an unsafe used crib. Ask your county public health department, WIC clinic, local Smart Start partnership, or Diaper Bank of NC partner about free Safe Sleep NC portable cribs and Pack 'n Plays."
      }
    ],
    bringList: [
      "Signed lease or proof of your new NC address (furniture banks usually schedule delivery after you have keys)",
      "Agency referral form or voucher from a social worker, school counselor, housing navigator, or shelter case manager (if required)",
      "Photo ID and doorway/stair measurements plus a clear room space for delivery"
    ],
    faqs: [
      {
        q: "How do I get a referral to an NC furniture bank if I don't have a caseworker?",
        a: "Start by calling 2-1-1 and asking which referring agencies partner with your local furniture bank (such as The Green Chair Project, Furnish For Good, Beds for Kids, or Furniture Bank for Greensboro). If you have school-age children, your child's public school social worker or counselor can often submit a referral; county DSS, local crisis ministries, and domestic violence agencies are also common referring partners."
      },
      {
        q: "Who qualifies for a free kids' bed from Sleep in Heavenly Peace in NC?",
        a: "Families living within an active NC chapter's service area who have children ages 3–17 currently sleeping on the floor, couch, or sharing a bed can apply online at shpbeds.org. No SSN is required, though wait times depend on local volunteer build dates."
      },
      {
        q: "Do NC furniture banks or Salvation Army deliver furniture for free?",
        a: "Sleep in Heavenly Peace delivers and assembles kids' beds for free. Regional furniture banks vary — some offer free or small-fee delivery within their county, while others ask you to bring a truck or van for pickup. Always confirm delivery rules when your referral is approved."
      }
    ]
  },
  {
    slug: "nc-medicaid-medical-transportation-nemt",
    datePublished: "2026-12-28",
    bucket: "Transportation",
    filterKey: "nemt",
    relatedHubSlug: "transportation",
    title: "NC Medicaid Free Medical Rides (NEMT) & Transit Guide",
    h1: "Free Medicaid medical transportation (NEMT) and rides in NC",
    description: "How to book free NC Medicaid medical rides (NEMT), county DSS transportation, rural county Dial-a-Ride transit & all NC Medicaid Managed Care plans.",
    eyebrow: "North Carolina Action Guide · Medical Rides & County Transit",
    intro: "Missing a doctor, dialysis, prenatal, or therapy appointment because you don't have a car can put your health at risk. NC Medicaid includes free Non-Emergency Medical Transportation (NEMT) statewide, and every NC county also operates public or rural community transit for residents with or without Medicaid.",
    callout: "Book Medicaid rides early: Request Non-Emergency Medical Transportation (NEMT) at least 2 to 3 business days before your appointment using the Member Services/Transportation number on the back of your NC Medicaid plan card, or call the NC Medicaid Contact Center at 1-888-245-0179.",
    steps: [
      {
        title: "Check Your NC Medicaid Plan Card First",
        body: "Most NC Medicaid members are enrolled in a Managed Care Standard Plan or an LME/MCO Tailored Plan, which arranges your free NEMT rides directly. If you have NC Medicaid Direct, your local county DSS office arranges your medical transportation."
      },
      {
        title: "Schedule Your Ride 2–3 Business Days Ahead",
        body: "Call your plan's Transportation/Member Services number (or county DSS for Medicaid Direct) with your Medicaid ID, appointment date/time, and clinic address. Mention if you need a wheelchair-accessible van, booster/car seat rules, or an escort/aide."
      },
      {
        title: "Ask About Mileage Reimbursement If a Friend or Family Member Drives You",
        body: "Don't want to wait on a shared shuttle? Ask your Medicaid health plan or county DSS if you can get gas/mileage reimbursement when a friend, neighbor, or relative drives you to an approved Medicaid-covered appointment (pre-authorization is usually required)."
      },
      {
        title: "No Medicaid? Use Your County's Rural Transit or ADA Paratransit",
        body: "All 100 North Carolina counties have a public or rural community transit agency (Dial-a-Ride / demand-response vans) offering low-cost door-to-door rides for medical visits, grocery runs, and work — with reduced or free fares for seniors 60+ and riders with disabilities."
      },
      {
        title: "Ask Clinics, Cancer Societies & Senior Centers for Extra Ride Help",
        body: "Many county aging agencies provide free senior medical rides, cancer patients can ask hospital social workers about volunteer driver programs, and veterans can ask their VA clinic about DAV volunteer vans or VA travel pay (NC4VETS: 1-844-624-8387)."
      }
    ],
    bringList: [
      "Your NC Medicaid ID card (with your health plan name and Member Services / NEMT phone number on the back)",
      "Exact appointment date, time, doctor/clinic name, street address, and clinic phone number",
      "Details on any mobility aid (wheelchair, walker, oxygen) or adult escort needed for the trip"
    ],
    quickTable: {
      heading: "Where to Request NC Medicaid Medical Rides (NEMT) by Health Plan",
      headers: ["NC Medicaid Plan / Program", "Plan Type", "How to Book Your Free NEMT Ride"],
      rows: [
        ["Healthy Blue", "Standard Plan", "Call the Member Services / Transportation number on the back of your Healthy Blue card (book 2–3 business days ahead)"],
        ["WellCare of North Carolina", "Standard Plan", "Call the Member Services / Transportation number on the back of your WellCare card (book 2–3 business days ahead)"],
        ["AmeriHealth Caritas NC", "Standard Plan", "Call the Member Services / Transportation number on the back of your AmeriHealth Caritas card (book 2–3 business days ahead)"],
        ["UnitedHealthcare Community Plan", "Standard Plan", "Call the Member Services / Transportation number on the back of your UnitedHealthcare card (book 2–3 business days ahead)"],
        ["Carolina Complete Health", "Standard Plan", "Call the Member Services / Transportation number on the back of your Carolina Complete Health card (book 2–3 business days ahead)"],
        ["Vaya Health", "Tailored Plan (LME/MCO)", "Call the Member Services / NEMT number on the back of your Vaya Health card (or county DSS if on Medicaid Direct)"],
        ["Alliance Health", "Tailored Plan (LME/MCO)", "Call the Member Services / NEMT number on the back of your Alliance Health card (or county DSS if on Medicaid Direct)"],
        ["Trillium Health Resources", "Tailored Plan (LME/MCO)", "Call the Member Services / NEMT number on the back of your Trillium card (or county DSS if on Medicaid Direct)"],
        ["Partners Health Management", "Tailored Plan (LME/MCO)", "Call the Member Services / NEMT number on the back of your Partners card (or county DSS if on Medicaid Direct)"],
        ["NC Medicaid Direct (No Plan)", "Statewide Direct", "Call your county DSS Medicaid Transportation desk — or call NC Medicaid Contact Center at 1-888-245-0179 to verify your plan"]
      ]
    },
    faqs: [
      {
        q: "How far in advance do I need to book an NC Medicaid NEMT ride?",
        a: "Standard NC Medicaid NEMT rides should be scheduled at least 2 to 3 business days before your appointment. If you have an urgent sick visit, hospital discharge, or dialysis schedule change, tell your plan's transportation desk right away to ask for an urgent ride exception."
      },
      {
        q: "Does NC Medicaid cover rides to the pharmacy or mental health therapy?",
        a: "Yes. NC Medicaid NEMT covers rides to any Medicaid-covered healthcare service — including primary care, specialists, dental clinics, counseling/behavioral health, prenatal care, dialysis, and picking up covered prescriptions."
      },
      {
        q: "How can I get a free or cheap ride to the doctor in NC without Medicaid?",
        a: "Contact your county public/rural transit agency (listed in our Transportation directory), your county Senior Center or Area Agency on Aging if you are 60+, or dial 2-1-1 to ask about local volunteer driver programs and transit vouchers."
      }
    ]
  },
  {
    slug: "nc-daycare-vouchers-childcare-subsidy",
    datePublished: "2026-12-28",
    bucket: "Childcare & Family Support",
    filterKey: "daycare",
    relatedHubSlug: "nc-dss-social-services",
    title: "NC Daycare Vouchers, Childcare Subsidies & Free NC Pre-K",
    h1: "NC daycare vouchers, childcare subsidies, and free NC Pre-K",
    description: "Apply for NC Subsidized Child Care Assistance (SCCA) vouchers at county DSS, Smart Start, free NC Pre-K, Head Start & CCR&R — plus WIC daycare FAQ.",
    eyebrow: "North Carolina Action Guide · Daycare Vouchers & Early Learning",
    intro: "Childcare is one of the biggest monthly expenses for working North Carolina parents. Between NC Subsidized Child Care Assistance (daycare vouchers), Smart Start scholarships, completely free NC Pre-K for 4-year-olds, and Head Start, you may be able to cut your childcare bill dramatically or pay $0.",
    callout: "Start with your [county DSS office](/help/nc-dss-social-services) to join the Subsidized Child Care Assistance (SCCA) waitlist — and apply at the same time for free NC Pre-K (for 4-year-olds) and Head Start (ages 0–5), which have separate funding and openings.",
    steps: [
      {
        title: "Apply for NC Subsidized Child Care Assistance (SCCA) at County DSS",
        body: "County DSS offices issue childcare vouchers that cover most of your tuition at licensed participating daycares and after-school programs if you are working, actively job hunting, attending school/job training, or in a qualifying family crisis. Ask your county DSS how to get on the waitlist right away and whether your family qualifies for priority placement."
      },
      {
        title: "Check Your Local Smart Start Partnership for Children",
        body: "Every NC county is served by a local Smart Start partnership that helps families navigate childcare subsidies, runs local scholarship funds, distributes free early-learning kits, and connects parents with quality licensed providers."
      },
      {
        title: "Apply for Free NC Pre-K (For Eligible 4-Year-Olds)",
        body: "NC Pre-K provides completely free, full-day, high-quality pre-kindergarten in all 100 NC counties for eligible children who turn 4 on or before August 31. Apply through your county school district or local Smart Start / NC Pre-K contracting agency — typically opening in spring for the upcoming school year, with rolling spots if openings remain."
      },
      {
        title: "Apply for Head Start & Early Head Start (Birth to Age 5)",
        body: "Head Start (ages 3–5) and Early Head Start (pregnant women and children ages 0–3) provide free full-day or part-day early education, nutritious meals, and developmental screenings for income-eligible families, families receiving SNAP/TANF/SSI, foster children, and unhoused families."
      },
      {
        title: "Use NC Child Care Resource & Referral (CCR&R) to Find Voucher-Accepting Centers",
        body: "Your regional NC Child Care Resource & Referral (CCR&R) office gives free, personalized searches for licensed 3-, 4-, and 5-star daycares and family childcare homes that accept NC childcare subsidies, have open infant or toddler slots, or offer sliding-scale tuition."
      }
    ],
    bringList: [
      "Photo ID and proof of NC county residency (utility bill or lease)",
      "Child's birth certificate or hospital record (and immunization records for daycare/NC Pre-K enrollment)",
      "Proof of household income from the last 30 days (pay stubs, employer verification, or benefit letter)",
      "Proof of work schedule, school enrollment, or job-training schedule for SCCA childcare vouchers"
    ],
    faqs: [
      {
        q: "Does WIC help with daycare in North Carolina?",
        a: "No. WIC only provides nutritious groceries, infant formula, nutrition education, and breastfeeding support — WIC does not pay for daycare or issue childcare vouchers. For daycare help in North Carolina, apply for Subsidized Child Care Assistance (SCCA) at your county DSS office, check your county Smart Start partnership, or apply for free NC Pre-K (age 4) and Head Start / Early Head Start (ages 0–5)."
      },
      {
        q: "Can parents without a Social Security number apply for NC childcare assistance for their U.S.-citizen children?",
        a: "Yes. Childcare subsidy eligibility is based on the child's citizenship or eligible immigration status — parents without an SSN can apply on behalf of their eligible U.S.-citizen child. Free NC Pre-K and Head Start also serve eligible young children regardless of a parent's SSN."
      },
      {
        q: "What if my county's DSS childcare voucher waitlist is long?",
        a: "Put your name on the DSS SCCA waitlist anyway (priority groups like unhoused families, foster families, and Work First participants move faster), and immediately apply to Head Start / Early Head Start, NC Pre-K (if your child is 4), local Smart Start scholarships, YMCA/Boys & Girls Club sliding-scale after-school programs, and ask CCR&R or 2-1-1 about local scholarship centers."
      }
    ]
  },
  {
    slug: "nc-free-counseling-and-mental-health",
    datePublished: "2026-12-28",
    bucket: "Mental Health & Crisis",
    filterKey: "counseling",
    esSlug: "guia-salud-mental-crisis",
    relatedHubSlug: "mental-health-and-crisis",
    title: "Free Counseling, 988 Crisis & Mental Health Help in NC",
    h1: "Free counseling, crisis lines, and mental health help in NC",
    description: "Free 24/7 NC mental health help: 988 crisis line, NC Peer Warmline, Behavioral Health Urgent Care walk-ins, mobile crisis, sliding-scale therapy & NAMI.",
    eyebrow: "North Carolina Action Guide · Counseling & 24/7 Crisis Care",
    intro: "You do not need health insurance or a large budget to get compassionate mental health care in North Carolina. Whether you need someone to talk to right now, walk-in crisis stabilization, or ongoing individual or family counseling, free and sliding-scale options exist in every county.",
    callout: "Need someone right now (24/7, free, confidential)? Call or text 988 (Veterans press 1 · Español press 2) · Non-clinical NC Peer Warmline: 1-855-733-7762 (1-855-PEERS-NC) · Domestic Violence Hotline: 1-800-799-7233.",
    steps: [
      {
        title: "Call or Text 988 — or Call the NC Peer Warmline (1-855-733-7762)",
        body: "For urgent emotional distress, suicidal thoughts, or substance use crisis, call or text 988 anytime to connect with trained NC crisis counselors. If you are not in immediate danger but want free 24/7 support from someone with lived recovery experience, call the NC Peer Warmline at 1-855-733-7762 (1-855-PEERS-NC)."
      },
      {
        title: "Walk Into a Behavioral Health Urgent Care (BHUC) Clinic",
        body: "Behavioral Health Urgent Care (BHUC) centers across North Carolina offer walk-in crisis assessments, short-term stabilization, medication bridges, and rapid therapy referrals — serving both insured and uninsured adults and youth without a crowded emergency room wait."
      },
      {
        title: "Request a Free 24/7 Mobile Crisis Team Through Your Regional LME/MCO",
        body: "North Carolina's regional behavioral health networks (Alliance Health, Trillium Health Resources, Vaya Health, and Partners Health Management) fund free 24/7 Mobile Crisis clinicians who can come directly to your home, school, or community location — whether you have NC Medicaid or are completely uninsured."
      },
      {
        title: "Use Sliding-Scale FQHC Therapy & University Free Counseling Clinics",
        body: "Federally Qualified Health Centers (FQHCs) offer ongoing counseling and behavioral health on a sliding fee scale with no SSN required. In addition, NC university counseling training clinics (supervised graduate clinicians) and community/faith-based nonprofits provide free or very low-cost individual, youth, and marriage/family counseling."
      },
      {
        title: "Connect with NAMI North Carolina Free Support Groups",
        body: "NAMI North Carolina and its local county affiliates run free peer-led mental health support groups (NAMI Connection), family support groups, and classes for individuals living with mental health conditions and their loved ones."
      }
    ],
    bringList: [
      "No documents are needed to call 988, the NC Peer Warmline (1-855-733-7762), or Mobile Crisis",
      "For ongoing sliding-scale FQHC or clinic counseling: photo ID, proof of NC county address, and recent income info (or self-attestation if unemployed)",
      "List of current medications and any insurance/NC Medicaid card if you have one"
    ],
    faqs: [
      {
        q: "Where can I find free or low-cost individual, marriage, or family counseling in North Carolina?",
        a: "Start with sliding-scale community health centers (FQHCs) in your county directory, university graduate counseling clinics (such as counseling and marriage & family therapy training clinics at NC public and private universities), nonprofit family service agencies, and Open Path / faith-based sliding-scale counselors. Dial 2-1-1 to ask for low-cost counseling clinics accepting uninsured clients in your county."
      },
      {
        q: "What is the difference between calling 988 and the NC Peer Warmline (1-855-733-7762)?",
        a: "988 connects you 24/7 with trained crisis counselors for urgent emotional distress, suicide prevention, or substance use crisis (and can link you to local Mobile Crisis teams). The NC Peer Warmline (1-855-733-7762) is also free and 24/7, staffed by Certified Peer Support Specialists who offer empathetic, non-clinical conversation, coping support, and resource navigation when you feel overwhelmed or lonely."
      },
      {
        q: "Can I get free mental health care in North Carolina if I am uninsured?",
        a: "Yes. State-funded services through your county's regional LME/MCO (Alliance Health, Trillium, Vaya Health, or Partners), Behavioral Health Urgent Care walk-in clinics, sliding-scale FQHCs, NCAFCC free clinics, and NAMI NC peer groups all serve uninsured NC residents."
      }
    ]
  }
];

export const ES_GUIDES = [
  {
    slug: "guia-facturas-luz-gas-lieap-cip",
    datePublished: "2026-12-28",
    enSlug: "nc-utility-bill-help-lieap-cip",
    bucket: "Utilities",
    esCatSlug: "luz-gas-y-agua",
    filterKey: "bucket",
    title: "Ayuda con Facturas de Luz, Gas y Agua en NC (LIEAP y CIP)",
    h1: "Cómo obtener ayuda para pagar facturas de luz, gas y agua en Carolina del Norte",
    description: "Guía en español para evitar cortes de luz, gas o agua en NC: programas CIP y LIEAP en ePASS, ayudas de empresas eléctricas y ministerios locales.",
    eyebrow: "Guía Práctica de Carolina del Norte · Facturas y Cortes de Servicios",
    intro: "Si recibiste un aviso de corte o estás atrasado con tus facturas de electricidad, gas natural, propano o agua en Carolina del Norte, existen programas estatales y comunitarios que pagan directamente a tu compañía de servicios.",
    callout: "¿Tienes aviso de corte hoy? Llama primero a tu compañía de luz o gas para pedir una extensión de 10 a 14 días por ayuda en trámite, solicita el programa CIP en el DSS de tu condado o en epass.nc.gov, y marca al 2-1-1 en español para ministerios locales.",
    steps: [
      {
        title: "Solicita el Programa de Intervención de Crisis (CIP) — Abierto Todo el Año",
        body: "CIP ayuda a hogares elegibles de NC que tienen un aviso de corte de electricidad o gas, o un tanque de propano vacío. Puedes solicitar en español en NC ePASS (epass.nc.gov) o en la oficina del DSS de tu condado. El pago aprobado se envía directamente a tu compañía."
      },
      {
        title: "Solicita LIEAP en Invierno para Gastos de Calefacción",
        body: "LIEAP entrega un pago anual único directamente a tu proveedor de calefacción. Normalmente abre en diciembre para hogares con adultos mayores de 60 años o personas con discapacidad, y en enero para todas las familias elegibles hasta el 31 de marzo o agotar fondos."
      },
      {
        title: "Pregunta por Fondos de Ayuda de Tu Compañía de Luz o Gas",
        body: "Duke Energy (Share the Warmth / Helping Hand), Dominion Energy (EnergyShare), Piedmont Natural Gas y las cooperativas eléctricas de NC colaboran con agencias como Salvation Army y ministerios locales para cubrir saldos vencidos."
      },
      {
        title: "Combina Ministerios Locales y Agencias de Acción Comunitaria (También para Agua)",
        body: "Si ya usaste CIP este año, si necesitas ayuda para pagar el agua o si no calificas por estatus en el DSS, iglesias locales, St. Vincent de Paul, Salvation Army y Agencias de Acción Comunitaria ofrecen ayudas de emergencia — muchas sin pedir Seguro Social."
      },
      {
        title: "Reduce Facturas Futuras con Climatización (WAP) y Descuento Lifeline",
        body: "El Programa de Climatización (WAP) ofrece aislamiento térmico y reparaciones de calefacción/aire sin costo para inquilinos y propietarios elegibles. El programa federal Lifeline también reduce tu factura mensual de teléfono o internet."
      }
    ],
    bringList: [
      "Copia de tu factura actual o aviso de corte (disconnect notice) con número de cuenta y saldo vencido",
      "Identificación con foto (licencia, identificación estatal o matrícula consular aceptada por ministerios locales)",
      "Comprobante de ingresos del hogar de los últimos 30 días (talones de pago, carta de beneficios o declaración de ingresos cero)",
      "Nombres y fechas de nacimiento de los miembros del hogar (muchas iglesias y ministerios locales no piden SSN)"
    ],
    faqs: [
      {
        q: "¿Cuánto paga el programa CIP de Carolina del Norte para luz o gas?",
        a: "El Programa de Intervención de Crisis (CIP) puede pagar hasta $600 por año fiscal estatal (1 de julio al 30 de junio) por hogar elegible para evitar o restablecer una desconexión de calefacción o enfriamiento."
      },
      {
        q: "¿Puedo pedir ayuda para pagar la factura del agua en Carolina del Norte?",
        a: "CIP y LIEAP solo cubren servicios de calefacción o enfriamiento (luz, gas, propano, leña). Para facturas atrasadas de agua, comunícate con Salvation Army, St. Vincent de Paul, ministerios de crisis locales, Agencias de Acción Comunitaria o llama al 2-1-1 en español."
      },
      {
        q: "¿Pueden familias sin Seguro Social recibir ayuda con la factura de luz en NC?",
        a: "Sí. Si hay un hijo ciudadano elegible en el hogar, los padres sin SSN pueden solicitar CIP o LIEAP en el DSS a nombre de la familia elegible; además, la mayoría de las iglesias, Salvation Army, St. Vincent de Paul y ministerios locales ayudan con facturas sin exigir número de Seguro Social."
      }
    ]
  },
  {
    slug: "guia-renta-vivienda-desalojo",
    datePublished: "2026-12-28",
    enSlug: "nc-eviction-and-rent-help",
    bucket: "Rent / Housing Assistance",
    esCatSlug: "renta-y-vivienda",
    filterKey: "bucket",
    title: "Ayuda de Renta, Desalojos y Propietarios en NC (Guía)",
    h1: "Ayuda de emergencia para renta, desalojos y propietarios en Carolina del Norte",
    description: "Dónde pedir ayuda para pagar alquiler atrasado, depósitos, defensa legal gratis contra desalojos (Legal Aid NC) y ayuda para propietarios en NC.",
    eyebrow: "Guía Práctica de Carolina del Norte · Renta, Desalojos y Vivienda",
    intro: "Atrasarte con la renta, recibir una citación de desalojo o enfrentar dificultades para pagar la hipoteca o reparar tu casa genera mucha angustia, pero no estás solo. En Carolina del Norte existen recursos tanto para inquilinos como ayuda para propietarios de vivienda.",
    callout: "¿Recibiste una citación de desalojo (Summary Ejectment)? Nunca faltes a tu audiencia en la corte. Llama hoy mismo a Legal Aid of North Carolina al 1-866-219-5262 (ayuda legal gratis con intérprete en español) y marca al 2-1-1 para agencias con fondos de renta disponibles.",
    steps: [
      {
        title: "Habla por Escrito con Tu Arrendador (Landlord) de Inmediato",
        body: "Pide un plan de pagos o unos días extra mientras tramitas ayuda. Casi todas las organizaciones que pagan renta atrasada envían el cheque directamente al arrendador y le piden firmar un formulario W-9."
      },
      {
        title: "Combina Ayudas de Ministerios Locales y Agencias de Acción Comunitaria",
        body: "Salvation Army, St. Vincent de Paul, Catholic Charities, ministerios locales de crisis y Agencias de Acción Comunitaria otorgan fondos de emergencia para alquiler y depósitos. Muchas familias combinan promesas de pago de 2 o 3 agencias para cubrir el mes completo."
      },
      {
        title: "Defiende Tus Derechos Gratis con Legal Aid of North Carolina",
        body: "Llama gratis al 1-866-219-5262 (legalaidnc.org) para asesoría legal civil y defensa contra desalojos en los 100 condados. En Carolina del Norte es ilegal que un propietario cambie las cerraduras o corte la luz/agua sin una orden judicial ejecutada por el sheriff."
      },
      {
        title: "Ayuda para Propietarios de Vivienda (Hipoteca y Reparaciones)",
        body: "Si eres dueño de tu casa y temes una ejecución hipotecaria (foreclosure) o necesitas arreglos urgentes, contacta a un asesor de vivienda gratuito aprobado por HUD para negociar con tu banco, y pregunta en tu condado por programas de reparación de vivienda (Urgent Repair Program), climatización (WAP) y Habitat for Humanity."
      },
      {
        title: "Inscríbete en Varias Autoridades de Vivienda para Sección 8 y Vivienda Asequible",
        body: "Puedes anotarte al mismo tiempo en listas de espera de Sección 8 y vivienda pública en varias ciudades y condados de NC, y preguntar en complejos con vales basados en proyectos (PBV) o créditos fiscales (LIHTC), que suelen avanzar más rápido."
      }
    ],
    bringList: [
      "Contrato de arrendamiento (lease) y datos de contacto del arrendador (o estado de cuenta de hipoteca si eres propietario)",
      "Aviso de cobro de 10 días, estado de cuenta de renta atrasada o citación de la corte (Summary Ejectment)",
      "Identificación con foto y comprobante de ingresos o de la emergencia reciente (pérdida de empleo, gasto médico, reducción de horas)"
    ],
    faqs: [
      {
        q: "¿Puede el dueño cambiar la cerradura o cortarme la luz si me atraso en la renta en NC?",
        a: "No. Los desalojos por cuenta propia son ilegales en Carolina del Norte sin importar tu estatus migratorio. El propietario debe presentar una demanda ante la corte y esperar una orden oficial del juez ejecutada por el sheriff. Si te amenazan con un cierre ilegal, llama a Legal Aid of NC al 1-866-219-5262."
      },
      {
        q: "¿Qué ayuda para propietarios de casa existe en Carolina del Norte?",
        a: "Los propietarios de bajos ingresos pueden acceder a asesoría gratuita contra ejecuciones hipotecarias (HUD-approved housing counselors), programas locales de reparación urgente de techos/plomería/calefacción, el Programa Estatal de Climatización (WAP) y fondos comunitarios por desastres. Llama al 2-1-1 en español para programas activos en tu condado."
      },
      {
        q: "¿Dónde consigo ayuda para el depósito de seguridad en Carolina del Norte?",
        a: "Los programas locales de Realojamiento Rápido (Rapid Re-Housing vía 2-1-1), Work First Emergency Assistance en el DSS para familias con hijos menores, Agencias de Acción Comunitaria, SSVF para veteranos (1-844-624-8387) y ministerios locales pueden ayudar con depósitos."
      }
    ]
  },
  {
    slug: "guia-ayuda-economica-emergencia",
    datePublished: "2026-12-28",
    enSlug: "nc-emergency-financial-assistance",
    bucket: "Tax & Financial Help",
    esCatSlug: "impuestos-y-finanzas",
    filterKey: "financial",
    title: "Ayuda Económica de Emergencia en NC — Guía en Español",
    h1: "Cómo obtener ayuda económica de emergencia en Carolina del Norte",
    description: "Programas reales de ayuda económica urgente en NC: Work First en el DSS, Agencias de Acción Comunitaria, impuestos gratis VITA y alerta contra estafas.",
    eyebrow: "Guía Práctica de Carolina del Norte · Apoyo Económico y Finanzas",
    intro: "Cuando enfrentas una pérdida de trabajo, una emergencia médica o una factura imposible de pagar, la ayuda financiera real en Carolina del Norte llega a través de pagos directos a tus facturas, fondos familiares de emergencia y reembolsos de impuestos sin comisiones. Sigue estos pasos seguros y evita estafas.",
    callout: "Alerta contra estafas: Ningún programa oficial del gobierno (DSS, 2-1-1, Work First) ni organización benéfica real te cobrará dinero por adelantado ni pedirá tarjetas de regalo para entregarte una ayuda económica. Comienza llamando al 2-1-1 en español.",
    steps: [
      {
        title: "Familias con Hijos Menores: Pregunta por Work First y Desvío de Beneficios en el DSS",
        body: "Las oficinas de DSS de cada condado ofrecen Work First Emergency Assistance y Benefit Diversion (un pago único de emergencia) para familias elegibles con hijos menores que enfrentan una crisis temporal de vivienda, servicios o transporte laboral. Padres sin SSN pueden preguntar por opciones para hijos ciudadanos elegibles."
      },
      {
        title: "Acude a Tu Agencia de Acción Comunitaria (CAA)",
        body: "Las Agencias de Acción Comunitaria atienden los 100 condados de NC con fondos federales CSBG para emergencias de alquiler, servicios públicos, apoyo laboral y estabilidad familiar."
      },
      {
        title: "Pide Apoyo a Ministerios de Crisis, Salvation Army y Cruz Roja",
        body: "Salvation Army, St. Vincent de Paul, Catholic Charities y ministerios locales emiten pagos de emergencia para facturas urgentes (muchos sin pedir Seguro Social). En caso de incendio o desastre natural, la Cruz Roja Americana brinda ayuda financiera inmediata."
      },
      {
        title: "Haz Tus Impuestos 100% Gratis con VITA o MyFreeTaxes (Aceptan SSN e ITIN)",
        body: "Evita pagar comisiones altas o préstamos sobre tu reembolso. Los centros gratuitos IRS VITA en NC y MyFreeTaxes.com te ayudan a declarar gratis y recibir el total de tus créditos fiscales; muchos sitios VITA atienden en español y aceptan número ITIN."
      },
      {
        title: "Protégete de Estafas de Préstamos o 'Ayudas Económicas por Teléfono'",
        body: "Cuelga de inmediato si alguien te promete una 'beca o ayuda del gobierno garantizada' a cambio de un depósito previo, envío por Zelle/Cash App, tarjetas de regalo o claves bancarias. Toda ayuda comunitaria y del DSS es gratuita."
      }
    ],
    bringList: [
      "Identificación con foto y comprobante de domicilio en tu condado de NC",
      "Documento de la emergencia (aviso de corte, estado de cuenta de renta, factura médica o carta de despido)",
      "Comprobantes de ingresos de los últimos 30 días o carta de cero ingresos",
      "Datos de contacto de tu arrendador o compañía de servicios para pagos directos"
    ],
    faqs: [
      {
        q: "¿Cómo sé si una oferta de ayuda económica por teléfono o redes sociales es una estafa?",
        a: "Es estafa si te piden pagar una cuota por adelantado, enviar dinero por Zelle, Cash App o tarjetas de regalo, o compartir tu contraseña bancaria para 'liberar fondos'. Los programas legítimos de NC (DSS, 2-1-1, agencias comunitarias) nunca cobran por solicitar ayuda."
      },
      {
        q: "¿Puedo recibir ayuda económica urgente en NC si no tengo Seguro Social?",
        a: "Sí. Ministerios de crisis, iglesias, Salvation Army, St. Vincent de Paul, Catholic Charities, la Cruz Roja en desastres y centros VITA con ITIN ayudan sin requerir SSN. Además, si tienes hijos nacidos en EE. UU., puedes preguntar en el DSS por ayudas para ellos."
      },
      {
        q: "¿Las agencias de emergencia entregan efectivo o pagan directamente la factura?",
        a: "La mayoría paga directamente al arrendador, a la compañía de electricidad o al proveedor del servicio en lugar de entregar dinero en efectivo, por lo que conviene llevar la factura o contrato con los datos del acreedor."
      }
    ]
  },
  {
    slug: "guia-salud-mental-crisis",
    datePublished: "2026-12-28",
    enSlug: "nc-free-counseling-and-mental-health",
    bucket: "Mental Health & Crisis",
    esCatSlug: "salud-mental-y-crisis",
    filterKey: "counseling",
    title: "Ayuda Gratis de Salud Mental, Consejería y 988 en NC",
    h1: "Consejería gratuita, líneas de crisis y salud mental en español en NC",
    description: "Apoyo emocional gratis en español en NC: línea 988 opción 2, NC Peer Warmline, clínicas de urgencia BHUC, crisis móvil y terapia económica sin SSN.",
    eyebrow: "Guía Práctica de Carolina del Norte · Salud Mental y Crisis 24/7",
    intro: "No necesitas seguro médico, mucho dinero ni Seguro Social para recibir apoyo emocional y atención de salud mental en Carolina del Norte. Existen líneas gratuitas en español las 24 horas, clínicas de urgencia sin cita y consejería individual o familiar de bajo costo en todo el estado.",
    callout: "Apoyo gratuito y confidencial 24/7: Llama o envía un texto al 988 y presiona 2 para español · Línea de Apoyo entre Pares NC Peer Warmline: 1-855-733-7762 · Violencia Doméstica en español: 1-800-799-7233.",
    steps: [
      {
        title: "Llama o Envía un Texto al 988 (Opción 2 en Español) o al NC Peer Warmline",
        body: "Si sientes angustia intensa, depresión, ansiedad o pensamientos de autolesión, llama o envía un mensaje de texto al 988 y presiona 2 para hablar gratis y en privado en español las 24 horas. Para apoyo emocional no clínico entre pares, marca al 1-855-733-7762."
      },
      {
        title: "Acude Sin Cita a una Clínica Behavioral Health Urgent Care (BHUC)",
        body: "Los centros Behavioral Health Urgent Care en Carolina del Norte atienden crisis de salud mental y consumo de sustancias sin necesidad de cita previa ni de esperar horas en una sala de emergencias, tanto para personas con seguro como sin seguro."
      },
      {
        title: "Pide un Equipo Móvil de Crisis 24/7 (LME/MCO)",
        body: "Las redes regionales de salud conductual de NC (Alliance Health, Trillium Health Resources, Vaya Health y Partners Health Management) cuentan con equipos móviles gratuitos que acuden a tu hogar o ubicación en una crisis — incluso si no tienes seguro médico."
      },
      {
        title: "Accede a Consejería Individual, de Pareja o Familiar a Bajo Costo (Sin SSN)",
        body: "Los centros de salud comunitarios (FQHC) ofrecen terapia y salud conductual con tarifas según tus ingresos sin pedir Seguro Social. Además, clínicas universitarias de consejería y organizaciones comunitarias brindan terapia individual, infantil y familiar/de pareja gratis o muy económica."
      },
      {
        title: "Únete a Grupos de Apoyo Gratuitos con NAMI North Carolina",
        body: "NAMI NC organiza grupos de apoyo gratuitos para personas con condiciones de salud mental y sus familias, además de orientación sobre recursos locales en tu condado."
      }
    ],
    bringList: [
      "No necesitas ningún documento ni seguro para llamar al 988, al 1-855-733-7762 ni a la línea de violencia doméstica (1-800-799-7233)",
      "Para citas de consejería continua en clínicas FQHC: identificación con foto (se suele aceptar matrícula consular), comprobante de domicilio y de ingresos para tarifa reducida",
      "Lista de medicamentos actuales y tarjeta de Medicaid si cuentas con ella"
    ],
    faqs: [
      {
        q: "¿Es confidencial llamar al 988 en español si no tengo papeles en Carolina del Norte?",
        a: "Sí. La línea 988 es gratuita, confidencial y disponible las 24 horas en español (presiona 2). No te pedirán estatus migratorio ni número de Seguro Social para recibir apoyo."
      },
      {
        q: "¿Dónde puedo encontrar terapia o consejería familiar barata sin seguro médico en NC?",
        a: "Busca centros de salud comunitarios (FQHC) en tu condado que cobran según tus ingresos y cuentan con intérpretes gratuitos, clínicas de entrenamiento de universidades de Carolina del Norte y organizaciones comunitarias sin fines de lucro. También puedes llamar gratis al 2-1-1 en español."
      },
      {
        q: "¿Qué hago si estoy sufriendo violencia doméstica o abuso en casa?",
        a: "Llama gratis y en español las 24 horas a la Línea Nacional de Violencia Doméstica al 1-800-799-7233. Te conectarán con un refugio confidencial, asesoría legal y apoyo emocional en tu condado sin importar tu estatus migratorio."
      }
    ]
  }
];
