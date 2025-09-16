module.exports = {
  default: {
    require: ['features/step_definitions/**/*.js', 'features/support/**/*.js'],
    format: ['progress'],
    publishQuiet: true,
    timeout: 60000  // Add timeout here
  }
}