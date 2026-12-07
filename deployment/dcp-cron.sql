-- 18:00 Makassar / Singapore, daily. Run only after checking the first report.
select cron.schedule('hdg-dcp-daily','0 10 * * *','select hdg_dcp_private.refresh()');
