const express = require('express')
const cors = require('cors')
const app = express()
const pool = require('./db')

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.send('API Laporan Jalan 🚀')
})

app.listen(8800, () => {
  console.log('Server running di http://localhost:8800')
})

app.get('/test-db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()')
    res.json(result.rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'DB error' })
  }
})

app.get('/sales', async (req, res) => {
  try {
    const {
      start,
      end,
      page = 1,
      limit = 20
    } = req.query

    const offset = (page - 1) * limit

    // 🔹 TOTAL DATA (buat pagination)
    const totalResult = await pool.query(
      `
      SELECT COUNT(*) 
      FROM testing.anandam_sales
      WHERE doc_date::date BETWEEN $1 AND $2
      `,
      [start, end]
    )

    const totalData = parseInt(totalResult.rows[0].count)
    const totalPage = Math.ceil(totalData / limit)

    // 🔹 DATA PER PAGE
    const dataResult = await pool.query(
      `
      SELECT *
      FROM testing.anandam_sales
      WHERE doc_date::date BETWEEN $1 AND $2
      ORDER BY doc_date ASC
      LIMIT $3 OFFSET $4
      `,
      [start, end, limit, offset]
    )

    res.json({
      page: Number(page),
      limit: Number(limit),
      totalData,
      totalPage,
      data: dataResult.rows
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Gagal ambil data sales' })
  }
})

app.get('/sales/summary', async (req, res) => {
  try {
    const { start, end } = req.query

    const result = await pool.query(
      `
      SELECT
        COUNT(*) AS total_transaksi,
        SUM(grand_total::numeric) AS total_penjualan
      FROM testing.anandam_sales
      WHERE doc_date::date BETWEEN $1 AND $2
      `,
      [start, end]
    )

    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: 'Gagal ambil summary' })
  }
})

app.get('/report', async (req, res) => {
  try {
    const { start, end } = req.query

    if (!start || !end) {
      return res.status(400).json({
        error: 'start dan end wajib diisi'
      })
    }

    // 🔹 SALES
    const salesData = await pool.query(
      `
      SELECT *
      FROM testing.anandam_sales
      WHERE doc_date::date BETWEEN $1 AND $2
      ORDER BY doc_date ASC
      `,
      [start, end]
    )

    const salesSummary = await pool.query(
      `
      SELECT
        COUNT(*) AS total_transaksi,
        SUM(grand_total::numeric) AS total_penjualan
      FROM testing.anandam_sales
      WHERE doc_date::date BETWEEN $1 AND $2
      `,
      [start, end]
    )

    // 🔹 PURCHASE
    const purchaseData = await pool.query(
      `
      SELECT *
      FROM anandam_purchase
      WHERE doc_date::date BETWEEN $1 AND $2
      ORDER BY doc_date ASC
      `,
      [start, end]
    )

    const purchaseSummary = await pool.query(
      `
      SELECT
        COUNT(*) AS total_transaksi,
        SUM(grand_total::numeric) AS total_pembelian
      FROM anandam_purchase
      WHERE doc_date::date BETWEEN $1 AND $2
      `,
      [start, end]
    )

    res.json({
      range: { start, end },
      sales: {
        summary: salesSummary.rows[0],
        data: salesData.rows
      },
      purchase: {
        summary: purchaseSummary.rows[0],
        data: purchaseData.rows
      }
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Gagal ambil laporan' })
  }
})

app.get('/sales/daily', async (req, res) => {
  const { start, end } = req.query

  const result = await pool.query(
    `
    SELECT
      doc_date::date AS tanggal,
      COUNT(*) AS total_transaksi,
      SUM(grand_total::numeric) AS total_penjualan
    FROM testing.anandam_sales
    WHERE doc_date::date BETWEEN $1 AND $2
    GROUP BY tanggal
    ORDER BY tanggal ASC
    `,
    [start, end]
  )

  res.json(result.rows)
})




// const express = require('express')
// const app = express()
// const port = 8800

// const bodyParser = require('body-parser')

// app.use(bodyParser.json())
// // app.use(bodyParser.urlencoded({ extended: false }))

// app.get('/', (req, res) => {
//   res.send('Hello World! Wakakakakak')
// })

// app.get('/about', (req, res) => {
//   res.send('Halaman About')
// })

// app.get('/hello', (req, res) => {
//     console.log({ requestFromOutside: req.query })
//   res.send('Halaman Hello')
// })

// app.post('/login', (req, res) => {
//     console.log({ requestFromOutside: req.body })
//   res.send('Login Berhasil')
// })

// app.put('/username', (req, res) => {
//   console.log({ updatedUsername: req.body })
//   res.send('Username Updated')
// })

// app.listen(port, () => {
//   console.log(`Example app listening on port ${port}`)
// })
