// Function yang ter-trigger otomatis saat spreadsheet dibuka
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('Mutasi Tools')
    .addItem('Cek Nama Sheet', 'checkSheetNames')
    .addItem('Buat Sheet Per Kelas', 'createClassSheets')
    .addItem('Hapus Sheet Per Kelas', 'deleteClassSheets')
    .addSeparator()
    .addItem('Refresh Siswa Highlighting', 'updateDatabaseSiswaHighlighting')
    .addToUi();
}

// Function untuk cek nama sheet yang tersedia
function checkSheetNames() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = spreadsheet.getSheets();
  const sheetNames = sheets.map(sheet => sheet.getName());

  const message = 'Sheet yang tersedia di spreadsheet ini:\n\n' +
    sheetNames.join('\n') +
    '\n\nTotal: ' + sheetNames.length + ' sheet';

  SpreadsheetApp.getUi().alert(message);
  console.log('Available sheets:', sheetNames);
  return sheetNames;
}

// Function untuk membuat sheet per kelas
function createClassSheets() {
  try {
    console.log('Creating class sheets...');

    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();

    // DETEKSI OTOMATIS: Coba berbagai nama sheet yang mungkin
    const possibleNames = [
      'Data Mutasi Siswa',
      'DatabaseSiswa',
      'DataSiswa',
      'Siswa',
      'Database Siswa',
      'Master Siswa'
    ];

    let dbSheet = null;
    let foundSheetName = '';

    // Coba semua nama yang mungkin
    for (const name of possibleNames) {
      dbSheet = spreadsheet.getSheetByName(name);
      if (dbSheet) {
        foundSheetName = name;
        break;
      }
    }

    // Jika masih tidak ditemukan, ambil sheet pertama yang mengandung kata "siswa"
    if (!dbSheet) {
      const allSheets = spreadsheet.getSheets();
      for (const sheet of allSheets) {
        const name = sheet.getName().toLowerCase();
        if (name.includes('siswa') || name.includes('database') || name.includes('data')) {
          dbSheet = sheet;
          foundSheetName = sheet.getName();
          break;
        }
      }
    }

    if (!dbSheet) {
      const availableSheets = spreadsheet.getSheets().map(s => s.getName());
      SpreadsheetApp.getUi().alert(
        '❌ TIDAK DAPAT MENEMUKAN SHEET DATABASE SISWA!\n\n' +
        'Sheet yang tersedia:\n' + availableSheets.join('\n') + '\n\n' +
        'Pastikan ada sheet yang berisi data siswa dengan kolom: NISN, NAMA, KELAS, JK'
      );
      return;
    }

    SpreadsheetApp.getUi().alert('✅ Ditemukan sheet database: "' + foundSheetName + '"');

    const data = dbSheet.getDataRange().getValues();
    if (data.length <= 1) {
      SpreadsheetApp.getUi().alert('❌ Sheet "' + foundSheetName + '" kosong atau hanya ada header!');
      return;
    }

    const [headers, ...rows] = data;

    // 1. Dapatkan background colors untuk mendeteksi siswa yang sudah di-highlight (sudah mutasi)
    const dataRange = dbSheet.getDataRange();
    const backgrounds = dataRange.getBackgrounds();

    // Skip header row, mulai dari row data pertama
    const rowBackgrounds = backgrounds.slice(1);

    console.log('Total rows in database:', rows.length);
    console.log('Total background checks:', rowBackgrounds.length);

    // 2. Filter siswa yang BELUM MUTASI saja (tidak ada highlight merah)
    const activeStudents = rows.filter((row, index) => {
      // Cek background color dari row ini
      const rowBg = rowBackgrounds[index];

      if (!rowBg || rowBg.length === 0) {
        // Jika tidak ada background data, anggap belum mutasi
        return true;
      }

      // Cek apakah ada cell di row ini yang di-highlight merah (#ffebee)
      // Highlight merah menandakan siswa sudah mutasi
      const hasRedHighlight = rowBg.some(bg => bg === '#ffebee');

      // Sertakan siswa yang TIDAK memiliki highlight merah
      return !hasRedHighlight;
    });

    const highlightedCount = rows.length - activeStudents.length;
    console.log('Students with red highlight (mutasi):', highlightedCount);
    console.log('Active students (no highlight):', activeStudents.length);

    console.log('Total active students:', activeStudents.length);

    if (activeStudents.length === 0) {
      SpreadsheetApp.getUi().alert('ℹ️ Tidak ada siswa aktif yang belum mutasi!');
      return;
    }

    // Group students by class (asumsikan kelas di kolom C/index 2, JK di kolom D/index 3)
    const classGroups = {};
    activeStudents.forEach(row => {
      const kelas = row[2] ? row[2].toString().trim() : 'Unknown';
      const jk = row[3] ? row[3].toString().trim().toUpperCase() : 'Unknown';

      if (!classGroups[kelas]) {
        classGroups[kelas] = [];
      }

      classGroups[kelas].push({
        nisn: row[0] ? row[0].toString().trim() : '',
        nama: row[1] ? row[1].toString().trim() : '',
        kelas: kelas,
        jk: jk
      });
    });

    // Create summary sheet
    let summarySheet = spreadsheet.getSheetByName('Summary Kelas');
    if (!summarySheet) {
      summarySheet = spreadsheet.insertSheet('Summary Kelas');
    } else {
      summarySheet.clear();
    }

    summarySheet.appendRow(['Kelas', 'Jumlah Siswa', 'Laki-Laki', 'Perempuan']);

    // Create sheet per class
    let totalSheetsCreated = 0;
    Object.keys(classGroups).sort().forEach(kelas => {
      const students = classGroups[kelas];

      // Hitung statistik gender
      const lakiLaki = students.filter(s => s.jk === 'L' || s.jk === 'LAKI-LAKI').length;
      const perempuan = students.filter(s => s.jk === 'P' || s.jk === 'PEREMPUAN').length;
      const total = students.length;

      // Update summary sheet
      summarySheet.appendRow([kelas, total, lakiLaki, perempuan]);

      // Create individual class sheet
      const sheetName = `Kelas ${kelas}`;
      let classSheet = spreadsheet.getSheetByName(sheetName);
      if (!classSheet) {
        classSheet = spreadsheet.insertSheet(sheetName);
      } else {
        classSheet.clear();
      }

      // Header
      classSheet.appendRow(['NISN', 'NAMA', 'KELAS', 'JK']);

      // Data siswa
      students.forEach(student => {
        classSheet.appendRow([student.nisn, student.nama, student.kelas, student.jk]);
      });

      // Tambahkan summary di akhir sheet (dengan separator)
      classSheet.appendRow(['', '', '', '']); // Baris separator kosong tapi dengan cells
      classSheet.appendRow(['STATISTIK KELAS', '', '', '']);
      classSheet.appendRow(['Total Siswa', total, '', '']);
      classSheet.appendRow(['Laki-Laki', lakiLaki, '', '']);
      classSheet.appendRow(['Perempuan', perempuan, '', '']);

      totalSheetsCreated++;
    });

    SpreadsheetApp.getUi().alert(
      `✅ BERHASIL!\n\n` +
      `📊 Dibuat ${totalSheetsCreated} sheet kelas\n` +
      `📋 Diperbarui sheet "Summary Kelas"\n` +
      `🚫 Difilter ${highlightedCount} siswa yang sudah di-highlight (mutasi)\n\n` +
      `Sheet yang dibuat:\n${Object.keys(classGroups).sort().map(k => `• Kelas ${k} (${classGroups[k].length} siswa)`).join('\n')}`
    );

    console.log('Class sheets created successfully');

  } catch (error) {
    console.error('Error creating class sheets:', error.toString());
    SpreadsheetApp.getUi().alert('❌ Error: ' + error.toString());
  }
}

// Function untuk menghapus sheet kelas
function deleteClassSheets() {
  try {
    console.log('Deleting class sheets...');

    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const sheets = spreadsheet.getSheets();
    let deletedCount = 0;
    const deletedNames = [];

    sheets.forEach(sheet => {
      const name = sheet.getName();
      if (name.startsWith('Kelas ') || name === 'Summary Kelas') {
        spreadsheet.deleteSheet(sheet);
        deletedCount++;
        deletedNames.push(name);
        console.log('Deleted sheet:', name);
      }
    });

    if (deletedCount > 0) {
      SpreadsheetApp.getUi().alert(
        `✅ BERHASIL!\n\n` +
        `🗑️ Dihapus ${deletedCount} sheet:\n${deletedNames.map(n => `• ${n}`).join('\n')}`
      );
    } else {
      SpreadsheetApp.getUi().alert('ℹ️ Tidak ada sheet kelas yang perlu dihapus');
    }

    console.log('Class sheets deleted successfully');

  } catch (error) {
    console.error('Error deleting class sheets:', error.toString());
    SpreadsheetApp.getUi().alert('❌ Error: ' + error.toString());
  }
}

// Function untuk refresh highlighting siswa dengan mutasi
function updateDatabaseSiswaHighlighting() {
  try {
    console.log('Updating student highlighting...');

    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();

    // DETEKSI OTOMATIS sheet database siswa
    const possibleNames = [
      'Data Mutasi Siswa',
      'DatabaseSiswa',
      'DataSiswa',
      'Siswa',
      'Database Siswa',
      'Master Siswa'
    ];

    let dbSheet = null;
    let foundSheetName = '';

    for (const name of possibleNames) {
      dbSheet = spreadsheet.getSheetByName(name);
      if (dbSheet) {
        foundSheetName = name;
        break;
      }
    }

    if (!dbSheet) {
      const allSheets = spreadsheet.getSheets();
      for (const sheet of allSheets) {
        const name = sheet.getName().toLowerCase();
        if (name.includes('siswa') || name.includes('database') || name.includes('data')) {
          dbSheet = sheet;
          foundSheetName = sheet.getName();
          break;
        }
      }
    }

    if (!dbSheet) {
      SpreadsheetApp.getUi().alert('❌ Tidak dapat menemukan sheet database siswa!');
      return;
    }

    const data = dbSheet.getDataRange().getValues();
    if (data.length <= 1) {
      SpreadsheetApp.getUi().alert('Sheet database kosong!');
      return;
    }

    // Cek apakah ada sheet DataMutasi
    const mutasiSheet = spreadsheet.getSheetByName('DataMutasi');
    if (!mutasiSheet || mutasiSheet.getLastRow() <= 1) {
      SpreadsheetApp.getUi().alert('ℹ️ Belum ada data mutasi (sheet DataMutasi kosong atau tidak ada)');
      return;
    }

    // Get students who have submitted mutasi
    const mutasiData = mutasiSheet.getDataRange().getValues();
    const nisnColumnIndex = 1; // NISN di kolom B (index 1)

    let studentsWithMutasi = [];
    mutasiData.slice(1).forEach(row => { // Skip header
      if (row[nisnColumnIndex]) {
        studentsWithMutasi.push(row[nisnColumnIndex].toString().trim());
      }
    });
    studentsWithMutasi = [...new Set(studentsWithMutasi)]; // Unique values

    // Apply highlighting
    const [headers, ...rows] = data;
    let highlightedCount = 0;

    // Clear existing formatting
    const rangeToClear = dbSheet.getRange(2, 1, rows.length, headers.length);
    rangeToClear.setBackground('white').setFontColor('black').setFontWeight('normal');

    // Apply highlighting for students with mutasi
    rows.forEach((row, index) => {
      const rowNumber = index + 2;
      const nisn = row[0] ? row[0].toString().trim() : '';

      if (studentsWithMutasi.includes(nisn)) {
        const rowRange = dbSheet.getRange(rowNumber, 1, 1, headers.length);
        rowRange.setBackground('#ffebee').setFontColor('#c62828').setFontWeight('bold');
        highlightedCount++;
      }
    });

    SpreadsheetApp.getUi().alert(
      `✅ BERHASIL!\n\n` +
      `🎨 Highlighting diperbarui di sheet "${foundSheetName}"\n` +
      `📍 ${highlightedCount} siswa yang sudah mengajukan mutasi di-highlight`
    );

    console.log(`Highlighting complete: ${highlightedCount} students highlighted`);

  } catch (error) {
    console.error('Error updating highlighting:', error.toString());
    SpreadsheetApp.getUi().alert('❌ Error: ' + error.toString());
  }
}
