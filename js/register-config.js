// STAGING ONLY. Keep this branch out of main.
// The TEST web app is never used without an explicit test-preview query.
export const REGISTER_TEST=new URLSearchParams(location.search).get('register-test')==='1';
export const REGISTER_ENDPOINT=REGISTER_TEST?'https://script.google.com/macros/s/AKfycbyeSR0naFflDahxOgoua1HZFDUiw-Hbg7z4KTfaVnx8-8hh4fqcqvdTASi0L4SdiZ_jRQ/exec':'';
