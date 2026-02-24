# Frontend To-Do — Inventory & Therapist Supply Request
## Dhania Tiaraputri Herdiani
## 2306165881

Inventory Management
1. Read Inventory List
- Buat halaman tabel daftar inventori
- Fetch data dari GET /api/inventory
- Tampilkan kolom: nama barang, kategori, stok, status
- Auto load data saat halaman dibuka
- Handle empty state (data kosong)
- Handle loading state

2. Create Inventory Item
- Buat modal atau halaman form tambah inventori
- Input field: nama barang, kategori, jumlah stok
- Validasi input wajib diisi
- Submit ke POST /api/inventory
- Tampilkan notifikasi sukses atau error
- Refresh tabel setelah berhasil create

3. Update Inventory Item
- Tambahkan tombol Edit pada tabel
- Form edit pre-fill data lama
- Submit ke PUT /api/inventory/{id}
- Update UI tanpa reload halaman

4. Delete Inventory Item
- Tambahkan tombol Delete pada tabel
- Tampilkan confirmation modal
- Call DELETE /api/inventory/{id}
- Remove item dari UI setelah delete

5. Low Stock Indicator
- Tampilkan badge status stok
- Highlight item dengan status Low Stock
- Conditional styling berdasarkan jumlah stok

6. Therapist Supply Request
- Create Supply Request (Therapist View)
- Buat form request alat
- Dropdown item inventori
- Input jumlah dan alasan request
- Submit ke POST /api/supply-request
- Tampilkan status pending setelah submit

7. Read Supply Request List (Supervisor View)
- Tabel daftar supply request
- Tampilkan status Pending / Approved / Rejected
- Fetch data dari GET /api/supply-request
- Sorting berdasarkan tanggal
- Approve / Reject Supply Request
- Tambahkan tombol Approve dan Reject
- Confirmation action sebelum submit
- Call PATCH /api/supply-request/{id}
- Update status langsung di UI
- Update Inventory After Approval
- Refresh inventory list setelah approval
- Update stok di tabel inventori secara otomatis
- Tampilkan feedback perubahan stok