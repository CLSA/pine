<!doctype html>
<html lang="en" data-bs-theme="custom">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">

  <script>
    const CENOZO_URL = "<?php print CENOZO3_URL; ?>";
    const ROOT_URL = "<?php print ROOT_URL; ?>";
    const APP_TITLE = "<?php print APP_TITLE; ?>";
  </script>

<?php $this->print_libs(); ?>

  <meta http-equiv="Pragma" content="no-cache">
  <meta http-equiv="Expires" content="-1">
  <title><?php echo APP_TITLE; ?></title>
</head>
<body class="loading">
  <div id="app-body" class="user-select-none">
    <div id="main-content" class="bg-white pt-2">
      <div class="container-fluid px-2 bg-white">
        <div class="container-fluid mb-2 p-0">
          <div class="card">
            <div class="card-header text-bg-primary fw-bold fs-5"><div class="d-flex">
              <div class="flex-grow-1">Loading...</div>
              <button type="button" name="refresh" class="btn btn-primary disabled px-2 py-0">
                <i class="bi bi-arrow-clockwise fs-5"></i>
              </button>
            </div></div>
            <div class="card-body">
              <div
                class="container-fluid loading text-primary text-center fs-5 fw-bold"
                style="height: 9em;"
              ></div>
            </div>
            <div class="card-footer text-bg-secondary fs-5"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
