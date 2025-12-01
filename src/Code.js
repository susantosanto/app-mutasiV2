// =============================================================================
// GABUNGAN SEMUA FUNCTION DARI FILE TERPISAH KE DALAM SATU FILE CODE.GS
// =============================================================================

// =============================================================================
// PENGATURAN GLOBAL
// GANTI DENGAN ID SPREADSHEET ANDA. Ini adalah langkah paling penting.
const SPREADSHEET_ID = "1w8ojwW9AItkhdghTkjOXXa0ha-_Jo6MXb4OD3K-ju-Q";

// =============================================================================

const Main = (function () {
    function prosesPengajuan(data) {
        try {
            // Log received data for debugging
            console.log('Received data:', JSON.stringify(data));

            const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
            console.log('Spreadsheet ID:', spreadsheet.getId());

            let sheet = spreadsheet.getSheetByName('DataMutasi');
            if (!sheet) {
                console.log('DataMutasi sheet not found, creating new sheet...');
                sheet = spreadsheet.insertSheet('DataMutasi');
                console.log('Created new DataMutasi sheet');
            } else {
                console.log('Found existing DataMutasi sheet');
            }

            // Check if we need to add headers
            if (sheet.getLastRow() === 0) {
                console.log('Adding headers to empty sheet');
                sheet.appendRow(
                    ['Waktu', "NISN", "Nama", "Kelas", "JK", "Wali", "Alamat", "Alasan",
                        "Sekolah Tujuan", "Alamat Tujuan", "Jenis Kelamin"
                    ]
                );
            } else {
                console.log('Sheet already has', sheet.getLastRow(), 'rows');
            }

            // Validate data
            if (!data || !data.nisn || !data.nama) {
                throw new Error('Data validation failed: NISN and Nama are required');
            }

            // Check if student already has mutasi submission
            const existingMutasi = checkStudentMutasiStatus(data.nisn);
            if (existingMutasi.hasMutasi) {
                console.log(`Duplicate submission detected for NISN: ${data.nisn}, Name: ${data.nama}`);
                console.log(`Previous submissions: ${existingMutasi.count}`);

                // We'll allow the submission but mark it as duplicate
                // This way we can track multiple submissions from the same student
                data.isDuplicateSubmission = true;
                data.previousSubmissionCount = existingMutasi.count;
            }

            // Prepare row data
            const rowData = [
                new Date(),
                data.nisn,
                data.nama,
                data.kelas,
                data.jk,
                data.wali,
                data.alamat,
                data.alasan,
                data.sekolahTujuan,
                data.alamatTujuan,
                data.jenisKelamin
            ];

            console.log('Appending row data:', rowData);
            sheet.appendRow(rowData);
            console.log('Successfully appended row to sheet');

            // Try to generate PDF, but don't fail the whole process if PDF generation fails
            try {
                PDF.generatePDFCustom(data);
                console.log('PDF generated successfully');
            } catch (pdfError) {
                console.error('PDF generation failed:', pdfError.toString());
                // Continue without PDF - the main data is saved
            }

            console.log('Process completed successfully');

            let message = 'Data berhasil disimpan ke spreadsheet';
            if (data.isDuplicateSubmission) {
                message += ` (Pengajuan ke-${data.previousSubmissionCount + 1} untuk siswa ini)`;
            }

            // Update highlighting in DatabaseSiswa sheet
            try {
                const highlightingResult = updateDatabaseSiswaHighlighting();
                if (highlightingResult.success) {
                    console.log('Successfully updated DatabaseSiswa highlighting:', highlightingResult);
                } else {
                    console.warn('Failed to update DatabaseSiswa highlighting:', highlightingResult.error);
                }
            } catch (highlightError) {
                console.error('Error updating highlighting:', highlightError.toString());
                // Don't fail the main process if highlighting fails
            }

            return { success: true, message: message };

        } catch (error) {
            console.error('Error in prosesPengajuan:', error.toString());
            console.error('Error stack:', error.stack);
            throw new Error('Gagal memproses pengajuan: ' + error.toString());
        }
    }
    return { prosesPengajuan };
})();

const Database = (function () {
    function getDatabaseSiswa() {
        const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
        // Coba beberapa nama sheet yang mungkin
        let sheet = spreadsheet.getSheetByName("DatabaseSiswa") ||
                   spreadsheet.getSheetByName("Data Mutasi Siswa");

        if (!sheet) {
            console.error("Error: Tidak dapat menemukan sheet DatabaseSiswa atau Data Mutasi Siswa");
            return [];
        }

        const data = sheet.getDataRange().getValues();
        if (data.length <= 1) {
            console.log("Warning: Sheet kosong atau hanya ada header");
            return [];
        }

        const [header, ...rows] = data;

        return rows.map(r => ({
            nisn: r[0] ? r[0].toString() : '',
            nama: r[1] ? r[1].toString() : '',
            kelas: r[2] ? r[2].toString() : ''
        })).filter(s => s.nisn && s.nama && s.kelas); // Filter data kosong
    }
    return { getDatabaseSiswa };
})();

const PDF = (function () {
    // ID tetap dari link kamu - JANGAN UBAH!
    const TEMPLATE_DOC_ID = "1dWJXrWhQX4iF58sDHr8eJUO8E3PtvxPP_ir3myPpRxI";  // Template Google Docs
    const FOLDER_PDF_ID = "1ix40PwIlIWG3cNtkUcl39YRzlVCG-g89";    // Folder PDF MUTASI

    function generatePDFCustom(data) {
        try {
            console.log('Memulai generate PDF untuk:', data.nama);

            // 1. Copy template file
            const templateFile = DriveApp.getFileById(TEMPLATE_DOC_ID);
            const tempCopy = templateFile.makeCopy(`Temp_SKP_${data.nisn}_${new Date().getTime()}`);
            const tempDoc = DocumentApp.openById(tempCopy.getId());
            const body = tempDoc.getBody();

            // 2. Format tanggal Indonesia
            const today = Utilities.formatDate(new Date(), "GMT+7", "dd MMMM yyyy");

            // 3. Replace semua placeholder (sesuaikan dengan template kamu)
            body.replaceText('{{tanggal}}', today);
            body.replaceText('{{nama}}', data.nama || 'Tidak diketahui');
            body.replaceText('{{nisn}}', data.nisn || 'Tidak diketahui');
            body.replaceText('{{kelas}}', data.kelas || 'Tidak diketahui');
            body.replaceText('{{jk}}', data.jk === 'L' ? 'Laki-laki' : (data.jk === 'P' ? 'Perempuan' : 'Tidak diketahui'));
            body.replaceText('{{wali}}', data.wali || 'Tidak diketahui');
            body.replaceText('{{alamat}}', data.alamat || 'Tidak diketahui');  // Di kode kamu, ini sebenarnya alamat siswa
            body.replaceText('{{alasan}}', data.alasan || 'Tidak diketahui');
            body.replaceText('{{sekolahTujuan}}', data.sekolahTujuan || 'Tidak diketahui');
            body.replaceText('{{alamatTujuan}}', data.alamatTujuan || 'Tidak diketahui');

            // Kalau ada placeholder tambahan di template, tambah di sini (misal {{alamatSiswa}} kalau ada)
            // body.replaceText('{{alamatSiswa}}', data.alamatSiswa || 'Tidak diketahui');  // Uncomment kalau perlu

            tempDoc.saveAndClose();
            console.log('Template berhasil diisi data');

            // 4. Convert ke PDF
            const pdfBlob = tempCopy.getAs('application/pdf');
            const pdfName = `SK_Mutasi_${data.nama.replace(/[^a-zA-Z0-9]/g, '_')}_${Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd")}.pdf`;
            const pdfFolder = DriveApp.getFolderById(FOLDER_PDF_ID);
            const pdfFile = pdfFolder.createFile(pdfBlob).setName(pdfName);

            // 5. Hapus file temp (biar Drive rapi)
            DriveApp.getFileById(tempCopy.getId()).setTrashed(true);

            const pdfUrl = pdfFile.getUrl();
            console.log('PDF berhasil dibuat di:', pdfUrl);
            return pdfUrl;  // Return URL PDF biar bisa dipake kalau perlu

        } catch (error) {
            console.error('ERROR generate PDF:', error.toString());
            console.error('Stack trace:', error.stack);
            // Jangan throw error → proses utama tetap jalan, cuma PDF gagal
            return null;
        }
    }

    return { generatePDFCustom };
})();

// Function untuk membuka file HTML (untuk Web App)
function doGet(e) {
    // Menggunakan createTemplateFromFile dan evaluate() adalah cara yang benar
    // agar web app dapat diakses oleh pengguna lain tanpa memberi mereka akses ke file script.
    return HtmlService.createTemplateFromFile('Form')
        .evaluate()
        .setTitle('Aplikasi Pengajuan Mutasi')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Function include sudah tidak diperlukan karena semua CSS & JS embedded dalam Form.html

// Diagnostic function to test spreadsheet connection
function testSpreadsheetConnection() {
    try {
        const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
        console.log('Spreadsheet ID:', spreadsheet.getId());
        console.log('Spreadsheet name:', spreadsheet.getName());

        const sheets = spreadsheet.getSheets();
        console.log('Available sheets:', sheets.map(s => s.getName()));

        // Check if DataMutasi sheet exists
        let dataMutasiSheet = spreadsheet.getSheetByName('DataMutasi');
        if (!dataMutasiSheet) {
            console.log('DataMutasi sheet not found, creating...');
            dataMutasiSheet = spreadsheet.insertSheet('DataMutasi');
        }

        console.log('DataMutasi sheet exists, last row:', dataMutasiSheet.getLastRow());

        // Test appending a test row
        const testData = [
            new Date(),
            'TEST_NISN',
            'Test Nama',
            'Test Kelas',
            'L',
            'Test Wali',
            'Test Alamat',
            'Test Alasan',
            'Test Sekolah Tujuan',
            'Test Alamat Tujuan',
            'LAKI-LAKI'
        ];

        dataMutasiSheet.appendRow(testData);
        console.log('Test row added successfully');

        return {
            success: true,
            message: 'Spreadsheet connection test successful',
            spreadsheetId: spreadsheet.getId(),
            spreadsheetName: spreadsheet.getName(),
            sheets: sheets.map(s => s.getName()),
            dataMutasiLastRow: dataMutasiSheet.getLastRow()
        };

    } catch (error) {
        console.error('Spreadsheet connection test failed:', error.toString());
        return {
            success: false,
            error: error.toString(),
            stack: error.stack
        };
    }
}

// Function to manually test from web interface
function testDatabaseConnection() {
    try {
        const data = Database.getDatabaseSiswa();
        console.log('Database test successful, found', data.length, 'students');
        return {
            success: true,
            studentCount: data.length,
            sampleData: data.slice(0, 3) // First 3 students as sample
        };
    } catch (error) {
        console.error('Database connection test failed:', error.toString());
        return {
            success: false,
            error: error.toString()
        };
    }
}

// Function to test dropdown data specifically
function testDropdownData() {
    try {
        console.log('Testing dropdown data...');
        const students = Database.getDatabaseSiswa();

        if (students.length === 0) {
            return {
                success: false,
                error: 'Tidak ada data siswa ditemukan di sheet DatabaseSiswa atau Data Mutasi Siswa',
                details: 'Periksa nama sheet atau pastikan ada data siswa'
            };
        }

        // Get unique classes
        const classes = [...new Set(students.map(s => s.kelas))].filter(c => c).sort();

        // Sample students per class
        const classSamples = {};
        classes.forEach(kelas => {
            classSamples[kelas] = students.filter(s => s.kelas === kelas).slice(0, 2);
        });

        return {
            success: true,
            totalStudents: students.length,
            totalClasses: classes.length,
            classes: classes,
            classSamples: classSamples,
            message: `Berhasil mengambil ${students.length} siswa dari ${classes.length} kelas`
        };

    } catch (error) {
        console.error('Dropdown data test failed:', error.toString());
        return {
            success: false,
            error: error.toString()
        };
    }
}

// =============================================================================
// BAGIAN INI ADALAH KUMPULAN FUNGSI YANG BOLEH DIAKSES DARI FRONTEND (HTML)
// Semua fungsi yang dipanggil oleh google.script.run harus ada di sini.
// =============================================================================

/**
 * Mengambil seluruh data siswa dari sheet 'DatabaseSiswa'.
 * Fungsi ini diekspos ke frontend.
 */
function getDatabaseSiswa() {
    return Database.getDatabaseSiswa();
}

/**
 * Memproses data pengajuan mutasi yang dikirim dari form.
 * Fungsi ini diekspos ke frontend.
 */
function prosesPengajuan(data) {
    return Main.prosesPengajuan(data);
}

/**
 * Test fungsi dropdown data - untuk debugging.
 * Fungsi ini diekspos ke frontend.
 */
function testDropdownData() {
    // Panggil fungsi testDropdownData yang sudah ada
    try {
        console.log('Testing dropdown data...');
        const students = Database.getDatabaseSiswa();

        if (students.length === 0) {
            return {
                success: false,
                error: 'Tidak ada data siswa ditemukan di sheet DatabaseSiswa atau Data Mutasi Siswa',
                details: 'Periksa nama sheet atau pastikan ada data siswa'
            };
        }

        // Get unique classes
        const classes = [...new Set(students.map(s => s.kelas))].filter(c => c).sort();

        // Sample students per class
        const classSamples = {};
        classes.forEach(kelas => {
            classSamples[kelas] = students.filter(s => s.kelas === kelas).slice(0, 2);
        });

        return {
            success: true,
            totalStudents: students.length,
            totalClasses: classes.length,
            classes: classes,
            classSamples: classSamples,
            message: `Berhasil mengambil ${students.length} siswa dari ${classes.length} kelas`
        };

    } catch (error) {
        console.error('Dropdown data test failed:', error.toString());
        return {
            success: false,
            error: error.toString()
        };
    }
}

// =============================================================================

// Function to check if student already submitted mutasi (exists in DataMutasi sheet)
function checkStudentMutasiStatus(nisn) {
    try {
        const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('DataMutasi');
        if (!sheet || sheet.getLastRow() <= 1) {
            // Sheet doesn't exist or only has headers
            return { hasMutasi: false, submissions: [] };
        }

        const data = sheet.getDataRange().getValues();
        const [headers, ...rows] = data;

        // Find NISN column (should be index 1 based on our headers)
        const nisnColumnIndex = 1;
        const submissions = [];

        rows.forEach((row, index) => {
            if (row[nisnColumnIndex] && row[nisnColumnIndex].toString() === nisn.toString()) {
                submissions.push({
                    rowIndex: index + 2, // +2 for header and 0-indexing
                    submissionDate: row[0], // First column is timestamp
                    nisn: row[nisnColumnIndex],
                    nama: row[nisnColumnIndex + 1] || 'Unknown',
                    kelas: row[nisnColumnIndex + 2] || 'Unknown'
                });
            }
        });

        return {
            hasMutasi: submissions.length > 0,
            submissions: submissions,
            count: submissions.length
        };

    } catch (error) {
        console.error('Error checking student mutasi status:', error.toString());
        return {
            hasMutasi: false,
            submissions: [],
            error: error.toString()
        };
    }
}

// Function to get list of students who have submitted mutasi
function getStudentsWithMutasi() {
    try {
        const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('DataMutasi');
        if (!sheet || sheet.getLastRow() <= 1) {
            return [];
        }

        const data = sheet.getDataRange().getValues();
        const [headers, ...rows] = data;

        const nisnColumnIndex = 1;
        const studentsWithMutasi = [];

        rows.forEach(row => {
            if (row[nisnColumnIndex]) {
                studentsWithMutasi.push(row[nisnColumnIndex].toString());
            }
        });

        // Return unique NISN values
        return [...new Set(studentsWithMutasi)];

    } catch (error) {
        console.error('Error getting students with mutasi:', error.toString());
        return [];
    }
}

// Test function to check mutasi status tracking
function testMutasiStatusTracking() {
    try {
        console.log('Testing mutasi status tracking...');

        const studentsWithMutasi = getStudentsWithMutasi();
        console.log('Students with mutasi:', studentsWithMutasi);

        // Test a few students
        const testResults = studentsWithMutasi.slice(0, 3).map(nisn => {
            const status = checkStudentMutasiStatus(nisn);
            return {
                nisn: nisn,
                hasMutasi: status.hasMutasi,
                count: status.count
            };
        });

        return {
            success: true,
            totalStudentsWithMutasi: studentsWithMutasi.length,
            testResults: testResults,
            allStudentsWithMutasi: studentsWithMutasi
        };

    } catch (error) {
        console.error('Test failed:', error.toString());
        return {
            success: false,
            error: error.toString()
        };
    }
}

// Function to highlight students with mutasi in DatabaseSiswa sheet
function updateDatabaseSiswaHighlighting() {
    try {
        console.log('Updating DatabaseSiswa highlighting...');

        const databaseSheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('DatabaseSiswa');
        if (!databaseSheet) {
            throw new Error('DatabaseSiswa sheet not found');
        }

        const data = databaseSheet.getDataRange().getValues();
        if (data.length <= 1) {
            console.log('DatabaseSiswa sheet is empty or has only headers');
            return { success: true, message: 'No students to highlight' };
        }

        const [headers, ...rows] = data;
        const nisnColumnIndex = 0; // NISN is first column

        // Get students with mutasi submissions
        const studentsWithMutasi = getStudentsWithMutasi();
        console.log('Students with mutasi to highlight:', studentsWithMutasi);

        let highlightedCount = 0;
        let normalCount = 0;

        // Clear all existing formatting first
        const rangeToClear = databaseSheet.getRange(2, 1, rows.length, headers.length);
        rangeToClear.setBackground('white').setFontColor('black').setFontWeight('normal');

        // Apply highlighting for students with mutasi
        rows.forEach((row, index) => {
            const rowNumber = index + 2; // +2 for header and 0-indexing
            const nisn = row[nisnColumnIndex] ? row[nisnColumnIndex].toString() : '';

            if (studentsWithMutasi.includes(nisn)) {
                // Highlight the entire row with red background
                const rowRange = databaseSheet.getRange(rowNumber, 1, 1, headers.length);
                rowRange.setBackground('#ffebee').setFontColor('#c62828').setFontWeight('bold');

                console.log(`Highlighted row ${rowNumber} for NISN: ${nisn}`);
                highlightedCount++;
            } else {
                // Ensure normal formatting for students without mutasi
                normalCount++;
            }
        });

        console.log(`Highlighting complete: ${highlightedCount} students highlighted, ${normalCount} students normal`);

        return {
            success: true,
            message: `Successfully updated highlighting`,
            highlighted: highlightedCount,
            normal: normalCount,
            total: highlightedCount + normalCount
        };

    } catch (error) {
        console.error('Error updating DatabaseSiswa highlighting:', error.toString());
        return {
            success: false,
            error: error.toString()
        };
    }
}

// Function to be called after successful mutasi submission
function refreshStudentHighlighting() {
    return updateDatabaseSiswaHighlighting();
}

// Manual function to refresh highlighting (can be called from frontend if needed)
function manualRefreshHighlighting() {
    try {
        const result = updateDatabaseSiswaHighlighting();
        return {
            success: true,
            message: 'DatabaseSiswa highlighting refreshed successfully',
            details: result
        };
    } catch (error) {
        console.error('Manual refresh failed:', error.toString());
        return {
            success: false,
            error: error.toString()
        };
    }
}

// onOpen trigger to add custom menu
function onOpen() {
    const ui = SpreadsheetApp.getUi(); // onOpen hanya berjalan saat spreadsheet dibuka, jadi getActive() aman di sini.
    ui.createMenu('Mutasi Tools')
        .addItem('Create Class Sheets', 'createClassSheets')
        .addItem('Delete Class Sheets', 'deleteClassSheets')
        .addSeparator()
        .addItem('Refresh Student Highlighting', 'updateDatabaseSiswaHighlighting')
        .addToUi();
}

// Function to delete class sheets and summary
function deleteClassSheets() {
    try {
        console.log('Deleting class sheets...');

        const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
        const sheets = spreadsheet.getSheets();
        let deletedCount = 0;

        sheets.forEach(sheet => {
            const name = sheet.getName();
            if (name.startsWith('Kelas ') || name === 'Summary Kelas') {
                spreadsheet.deleteSheet(sheet);
                deletedCount++;
                console.log('Deleted sheet:', name);
            }
        });

        console.log('Class sheets deleted successfully');
        return {
            success: true,
            message: `Successfully deleted ${deletedCount} class sheets`,
            deletedSheets: deletedCount
        };

    } catch (error) {
        console.error('Error deleting class sheets:', error.toString());
        return {
            success: false,
            error: error.toString()
        };
    }
}

// Function to create sheets per class with student lists and summary
function createClassSheets() {
    try {
        console.log('Creating class sheets...');

        const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
        const dbSheet = spreadsheet.getSheetByName('DatabaseSiswa');

        if (!dbSheet) {
            throw new Error('DatabaseSiswa sheet not found');
        }

        const data = dbSheet.getDataRange().getValues();
        if (data.length <= 1) {
            throw new Error('DatabaseSiswa sheet is empty');
        }

        const [headers, ...rows] = data;

        // Group students by class
        const classGroups = {};
        rows.forEach(row => {
            const kelas = row[2] ? row[2].toString() : 'Unknown'; // KELAS is column index 2
            if (!classGroups[kelas]) {
                classGroups[kelas] = [];
            }
            classGroups[kelas].push({
                nisn: row[0] ? row[0].toString() : '',
                nama: row[1] ? row[1].toString() : '',
                kelas: kelas
            });
        });

        // Create summary sheet
        let summarySheet = spreadsheet.getSheetByName('Summary Kelas');
        if (!summarySheet) {
            summarySheet = spreadsheet.insertSheet('Summary Kelas');
        } else {
            summarySheet.clear();
        }

        summarySheet.appendRow(['Kelas', 'Jumlah Siswa']);
        Object.keys(classGroups).sort().forEach(kelas => {
            summarySheet.appendRow([kelas, classGroups[kelas].length]);
        });

        // Create sheet per class
        Object.keys(classGroups).sort().forEach(kelas => {
            const sheetName = `Kelas ${kelas}`;
            let classSheet = spreadsheet.getSheetByName(sheetName);
            if (!classSheet) {
                classSheet = spreadsheet.insertSheet(sheetName);
            } else {
                classSheet.clear();
            }

            classSheet.appendRow(['NISN', 'NAMA', 'KELAS']);
            classGroups[kelas].forEach(student => {
                classSheet.appendRow([student.nisn, student.nama, student.kelas]);
            });
        });

        console.log('Class sheets created successfully');
        return {
            success: true,
            message: 'Sheets created successfully',
            classesCreated: Object.keys(classGroups).length,
            summarySheet: 'Summary Kelas'
        };

    } catch (error) {
        console.error('Error creating class sheets:', error.toString());
        return {
            success: false,
            error: error.toString()
        };
    }
}
