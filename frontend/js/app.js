(function() {
    'use strict';

    // ── State ──
    var todos = [];
    var courses = [];
    var weather = { now: null, forecast: [], insights: [], yesterday_temp: 0 };
    var quote = '';
    var editingTodoId = null;
    var editingCourseId = null;
    var schoolWeek = 0;
    var todayStr = '';
    var todayDow = 0;
    var courseViewDate = null;
    var plate = [];
    var allFoods = [];
    var presets = [];
    var anniLabel = '';
    var anniDate = '';
    var dayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    var wheelItems = [];
    var wheelCats = [];
    var wheelSpinning = false;
    var wheelCandidates = [];
    var wheelResultItem = null;
    var wheelCatalogData = null;
    var wheelCatalogCat = '';

    // ── Init ──
    function init() {
        var d = new Date();
        todayStr = d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate());
        todayDow = d.getDay() === 0 ? 6 : d.getDay() - 1;
        courseViewDate = new Date(d);
        document.getElementById('headerDate').textContent = todayStr;

        loadSettings();
        loadAll();

        // Add buttons
        document.getElementById('addTodoBtn').addEventListener('click', function() { openTodoModal(null); });
        document.getElementById('addCourseBtn').addEventListener('click', function() { openCourseModal(null); });

        // Course date navigation
        document.getElementById('coursePrevDay').addEventListener('click', function() { shiftCourseDate(-1); });
        document.getElementById('courseNextDay').addEventListener('click', function() { shiftCourseDate(1); });
        document.getElementById('courseBackToday').addEventListener('click', function() { shiftCourseDate(0); });

        // Anniversary
        document.getElementById('anniversarySet').addEventListener('click', openAnniversaryModal);
        document.getElementById('anniversaryCancel').addEventListener('click', closeModal);
        document.getElementById('anniversarySave').addEventListener('click', saveAnniversary);

        // Modals
        document.getElementById('modalOverlay').addEventListener('click', function(e) {
            if (e.target === this) closeModal();
        });
        document.getElementById('todoCancel').addEventListener('click', closeModal);
        document.getElementById('todoSave').addEventListener('click', saveTodo);
        document.getElementById('courseCancel').addEventListener('click', closeModal);
        document.getElementById('courseSave').addEventListener('click', saveCourse);

        // Period
        document.getElementById('periodCard').addEventListener('click', openPeriodModal);
        document.getElementById('periodCancel').addEventListener('click', closeModal);
        document.getElementById('periodSave').addEventListener('click', savePeriod);

        // Calorie
        document.getElementById('calorieCard').addEventListener('click', openCalorieModal);
        document.getElementById('calorieCancel').addEventListener('click', closeModal);
        document.getElementById('calorieClear').addEventListener('click', clearPlate);
        document.getElementById('presetSave').addEventListener('click', savePreset);
        document.getElementById('foodCategory').addEventListener('change', function() { renderFoodList(); });
        document.getElementById('foodSearch').addEventListener('input', function() { renderFoodList(); });

        // Quote banner
        document.getElementById('quoteBanner').addEventListener('click', loadQuote);

        // Theme picker
        document.querySelectorAll('.theme-dot').forEach(function(btn) {
            btn.addEventListener('click', function() { setTheme(this.dataset.theme); });
        });

        // Background switcher
        document.getElementById('bgSwitcher').addEventListener('click', cycleBackground);

        // Wheel
        document.getElementById('wheelCard').addEventListener('click', openWheelModal);
        document.getElementById('wheelCancel').addEventListener('click', closeModal);
        document.getElementById('wheelSpinBtn').addEventListener('click', spinWheel);
        document.getElementById('wheelAddBtn').addEventListener('click', addWheelItem);
        document.getElementById('wheelCatFilter').addEventListener('change', renderWheelList);
        document.getElementById('wheelSearch').addEventListener('input', renderWheelList);
        document.getElementById('wheelCatalogToggle').addEventListener('click', toggleWheelCatalog);
        document.getElementById('wheelSpinCategory').addEventListener('change', function() {
            if (!wheelSpinning) loadWheelCandidates();
        });

        // Service worker
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js').then(function() {
                setTimeout(function() { subscribePush(); }, 3000);
            });
        }
    }

    function pad(n) { return String(n).padStart(2, '0'); }

    // ── API Loading ──
    function loadAll() {
        loadSchoolWeek();
        loadTodos();
        loadCourses();
        loadWeather();
        loadQuote();
        loadPeriod();
        loadWheelMini();
    }

    function loadTodos() {
        api.todos.list('all').then(function(data) {
            todos = data;
            renderTodos();
        }).catch(function() { renderTodos(); });
    }

    function loadCourses() {
        api.courses.list().then(function(data) {
            courses = data;
            renderCourses();
        }).catch(function() { renderCourses(); });
    }

    function loadSchoolWeek() {
        api.schoolWeek.get().then(function(data) {
            schoolWeek = data.week;
            document.getElementById('weekBadge').textContent = '第' + schoolWeek + '周';
        }).catch(function() {});
    }

    function loadWeather() {
        api.weather.get().then(function(data) {
            weather = data;
            renderWeather();
        }).catch(function() { renderWeather(); });
    }

    function loadQuote() {
        api.quote.get().then(function(data) {
            quote = data.text || '';
            document.getElementById('quoteText').textContent = quote || '每一天都值得被珍藏';
            document.getElementById('quoteBanner').style.display = '';
        }).catch(function() {
            document.getElementById('quoteText').textContent = '每一天都值得被珍藏';
        });
    }

    // ── Render Todos ──
    function renderTodos() {
        var list = document.getElementById('todoList');
        var empty = document.getElementById('todoEmpty');
        var count = document.getElementById('todoCount');
        var display = todos.filter(function(t) {
            return !t.completed && (!t.due_date || t.due_date >= todayStr);
        }).sort(function(a, b) {
            if (a.is_important !== b.is_important) return b.is_important - a.is_important;
            if (!a.due_date) return 1;
            if (!b.due_date) return -1;
            return a.due_date.localeCompare(b.due_date);
        });

        count.textContent = '(' + display.length + ')';

        if (display.length === 0) {
            list.innerHTML = '';
            empty.style.display = '';
        } else {
            empty.style.display = 'none';
            list.innerHTML = display.map(function(t) {
                var daysLeft = '';
                if (t.due_date) {
                    var due = new Date(t.due_date);
                    var today = new Date(todayStr);
                    var diff = Math.ceil((due - today) / (1000*60*60*24));
                    if (diff === 0) daysLeft = '<span class="todo-deadline today">今天</span>';
                    else if (diff === 1) daysLeft = '<span class="todo-deadline tomorrow">明天</span>';
                    else if (diff > 1) daysLeft = '<span class="todo-deadline future">' + diff + '天后</span>';
                    else daysLeft = '<span class="todo-deadline overdue">已过期</span>';
                }
                return '<div class="todo-card card' + (t.completed ? ' completed' : '') + (t.is_important ? ' important' : '') + '">' +
                    '<div class="todo-left"><div class="checkbox' + (t.completed ? ' checked' : '') + '" data-id="' + t.id + '">' +
                    (t.completed ? '<span>&#10003;</span>' : '') + '</div></div>' +
                    '<div class="todo-main" data-id="' + t.id + '">' +
                    '<div class="todo-title">' + esc(t.title) + '</div>' +
                    '<div class="todo-meta">' +
                    (t.due_date ? '<span class="todo-date">' + t.due_date + '</span>' : '') +
                    daysLeft +
                    (t.is_important ? '<span class="badge-important">重要</span>' : '') +
                    (t.category !== 'default' ? '<span class="todo-category">' + t.category + '</span>' : '') +
                    '</div></div>' +
                    '<button class="todo-delete" data-id="' + t.id + '">&times;</button></div>';
            }).join('');

            list.querySelectorAll('.checkbox').forEach(function(el) {
                el.addEventListener('click', function() { toggleTodo(parseInt(this.dataset.id)); });
            });
            list.querySelectorAll('.todo-main').forEach(function(el) {
                el.addEventListener('click', function() { openTodoModal(parseInt(this.dataset.id)); });
            });
            list.querySelectorAll('.todo-delete').forEach(function(el) {
                el.addEventListener('click', function(e) { e.stopPropagation(); deleteTodo(parseInt(this.dataset.id)); });
            });
        }
    }

    function esc(s) {
        var d = document.createElement('div');
        d.textContent = s;
        return d.innerHTML;
    }

    function toggleTodo(id) {
        var todo = todos.find(function(t) { return t.id === id; });
        if (!todo) return;
        todo.completed = !todo.completed;
        api.todos.update(id, { completed: todo.completed }).then(function() {
            renderTodos();
            toast(todo.completed ? '已完成 ✓' : '已恢复');
        });
    }

    function deleteTodo(id) {
        api.todos.delete(id).then(function() {
            todos = todos.filter(function(t) { return t.id !== id; });
            renderTodos();
            toast('已删除');
        });
    }

    function openTodoModal(id) {
        editingTodoId = id;
        var todo = id ? todos.find(function(t) { return t.id === id; }) : null;
        document.getElementById('todoModalTitle').textContent = todo ? '编辑待办' : '新建待办';
        document.getElementById('todoTitle').value = todo ? todo.title : '';
        document.getElementById('todoContent').value = todo ? todo.content : '';
        document.getElementById('todoDueDate').value = todo ? todo.due_date : '';
        document.getElementById('todoImportant').checked = todo ? todo.is_important : false;
        document.getElementById('todoCategory').value = todo ? todo.category : 'default';
        showModal('todo');
    }

    function saveTodo() {
        var data = {
            title: document.getElementById('todoTitle').value.trim(),
            content: document.getElementById('todoContent').value.trim(),
            due_date: document.getElementById('todoDueDate').value,
            is_important: document.getElementById('todoImportant').checked,
            category: document.getElementById('todoCategory').value,
        };
        if (!data.title) return;
        if (editingTodoId) {
            api.todos.update(editingTodoId, data).then(function(updated) {
                var idx = todos.findIndex(function(t) { return t.id === editingTodoId; });
                if (idx >= 0) Object.assign(todos[idx], updated);
                renderTodos(); closeModal(); toast('已保存');
            });
        } else {
            api.todos.create(data).then(function(created) {
                todos.unshift(created);
                renderTodos(); closeModal(); toast('已保存');
            });
        }
    }

    function shiftCourseDate(delta) {
        if (delta === 0) {
            courseViewDate = new Date();
        } else {
            courseViewDate.setDate(courseViewDate.getDate() + delta);
        }
        renderCourses();
    }

    // ── Render Courses ──
    function isWeekActive(weeksStr) {
        if (!weeksStr || !schoolWeek) return true;
        var parts = weeksStr.split('-');
        if (parts.length !== 2) return true;
        return schoolWeek >= parseInt(parts[0]) && schoolWeek <= parseInt(parts[1]);
    }

    function renderCourses() {
        var list = document.getElementById('courseList');
        var empty = document.getElementById('courseEmpty');
        var viewDow = courseViewDate.getDay() === 0 ? 6 : courseViewDate.getDay() - 1;
        var viewStr = courseViewDate.getFullYear() + '-' + pad(courseViewDate.getMonth()+1) + '-' + pad(courseViewDate.getDate());
        var isToday = viewStr === todayStr;

        document.getElementById('courseViewDate').textContent =
            viewStr + ' ' + dayNames[viewDow] + (isToday ? '（今天）' : '');
        document.getElementById('courseBackToday').style.display = isToday ? 'none' : '';

        var todayCourses = courses.filter(function(c) {
            return c.day_of_week === viewDow && isWeekActive(c.weeks);
        }).sort(function(a, b) {
            return a.start_time.localeCompare(b.start_time);
        });

        if (todayCourses.length === 0) {
            list.innerHTML = '';
            empty.style.display = '';
        } else {
            empty.style.display = 'none';
            list.innerHTML = todayCourses.map(function(c) {
                return '<div class="course-card card" data-id="' + c.id + '">' +
                    '<div class="course-time-badge">' + c.start_time + '<br>' + c.end_time + '</div>' +
                    '<div class="course-info">' +
                    '<div class="course-name">' + esc(c.name) +
                    '<span class="course-weeks">第' + c.weeks + '周</span></div>' +
                    '<div class="course-detail">' +
                    (c.location ? '📍' + esc(c.location) + ' ' : '') +
                    (c.teacher ? '👩‍🏫' + esc(c.teacher) : '') +
                    '</div></div></div>';
            }).join('');

            list.querySelectorAll('.course-card').forEach(function(el) {
                el.addEventListener('click', function() { openCourseModal(parseInt(this.dataset.id)); });
            });
        }
    }

    function openCourseModal(id) {
        editingCourseId = id;
        var c = id ? courses.find(function(x) { return x.id === id; }) : null;
        document.getElementById('courseModalTitle').textContent = c ? '编辑课程' : '添加课程';
        document.getElementById('courseName').value = c ? c.name : '';
        document.getElementById('courseDay').value = c ? c.day_of_week : todayDow;
        document.getElementById('courseStart').value = c ? c.start_time : '08:00';
        document.getElementById('courseEnd').value = c ? c.end_time : '09:30';
        document.getElementById('courseLocation').value = c ? c.location : '';
        document.getElementById('courseTeacher').value = c ? c.teacher : '';
        document.getElementById('courseNote').value = c ? c.note : '';
        showModal('course');
    }

    function saveCourse() {
        var data = {
            name: document.getElementById('courseName').value.trim(),
            day_of_week: parseInt(document.getElementById('courseDay').value),
            start_time: document.getElementById('courseStart').value,
            end_time: document.getElementById('courseEnd').value,
            location: document.getElementById('courseLocation').value.trim(),
            teacher: document.getElementById('courseTeacher').value.trim(),
            note: document.getElementById('courseNote').value.trim(),
        };
        if (!data.name) return;
        if (editingCourseId) {
            api.courses.update(editingCourseId, data).then(function(updated) {
                var idx = courses.findIndex(function(x) { return x.id === editingCourseId; });
                if (idx >= 0) Object.assign(courses[idx], updated);
                renderCourses(); closeModal(); toast('已保存');
            });
        } else {
            api.courses.create(data).then(function(created) {
                courses.push(created);
                renderCourses(); closeModal(); toast('已保存');
            });
        }
    }

    // ── Render Weather ──
    function renderWeather() {
        var now = weather.now;
        if (!now || !now.temp) {
            document.getElementById('weatherIcon').textContent = '🌈';
            document.getElementById('weatherTemp').textContent = '--°C';
            document.getElementById('weatherDesc').textContent = '天气加载中...';
            return;
        }

        document.getElementById('weatherIcon').textContent = weatherIcon(now.text);
        document.getElementById('weatherTemp').textContent = now.temp + '°C';
        document.getElementById('weatherDesc').textContent = now.text;

        // Today's temp range
        var todayF = weather.forecast && weather.forecast[0];
        var rangeEl = document.getElementById('weatherRange');
        if (todayF && todayF.tempMax && todayF.tempMin) {
            rangeEl.textContent = '↑' + todayF.tempMax + '° ↓' + todayF.tempMin + '°';
            rangeEl.style.display = '';
        } else {
            rangeEl.style.display = 'none';
        }
        document.getElementById('weatherDetail').innerHTML =
            '<span>体感 <b>' + (now.feelsLike || '?') + '°C</b></span>' +
            '<span>湿度 <b>' + (now.humidity || '?') + '%</b></span>' +
            '<span>风力 <b>' + (now.windDir || '') + ' ' + (now.windScale || '') + '级</b></span>';

        var diff = weather.yesterday_temp ? parseInt(now.temp) - weather.yesterday_temp : 0;
        var tc = document.getElementById('tempChange');
        if (diff !== 0 && weather.yesterday_temp > 0) {
            tc.style.display = '';
            tc.innerHTML = diff > 0 ? '📈 比昨天高 <b>' + diff + '°C</b>' : '📉 比昨天低 <b>' + (-diff) + '°C</b>';
        } else if (weather.yesterday_temp > 0) {
            tc.style.display = '';
            tc.innerHTML = '➡️ 和昨天一样';
        } else {
            tc.style.display = 'none';
        }

        // Insights
        var insList = document.getElementById('insightsList');
        if (weather.insights && weather.insights.length) {
            insList.style.display = '';
            insList.innerHTML = weather.insights.map(function(i) {
                return '<div class="insight-card"><span class="insight-icon">' + i.icon + '</span><span>' + i.text + '</span></div>';
            }).join('');
        } else {
            insList.style.display = 'none';
        }

        // Forecast
        document.getElementById('forecastRow').innerHTML = (weather.forecast || []).map(function(d) {
            return '<div class="forecast-item">' +
                '<div style="font-size:11px;">' + d.fxDate.slice(5) + '</div>' +
                '<div class="fc-icon">' + weatherIcon(d.textDay) + '</div>' +
                '<div><span class="fc-high">' + d.tempMax + '°</span> <span class="fc-low">' + d.tempMin + '°</span></div>' +
                '</div>';
        }).join('');
    }

    function weatherIcon(text) {
        var map = {
            '晴': '☀️', '多云': '⛅', '阴': '☁️',
            '小雨': '🌧️', '中雨': '🌧️', '大雨': '⛈️', '暴雨': '⛈️', '雷阵雨': '⛈️',
            '阵雨': '🌦️', '雨': '🌧️', '雪': '❄️', '小雪': '❄️', '中雪': '❄️', '大雪': '❄️',
            '雾': '🌫️', '霾': '🌫️', '沙尘': '💨'
        };
        if (!text) return '🌈';
        for (var k in map) { if (text.indexOf(k) >= 0) return map[k]; }
        return '🌈';
    }

    // ── Settings ──
    function loadSettings() {
        api.settings.getAll().then(function(data) {
            var theme = data.theme || 'kuromi';
            applyTheme(theme, true);
            if (data.anniversary_label) anniLabel = data.anniversary_label;
            if (data.anniversary_date) anniDate = data.anniversary_date;
            if (data.bg_index) bgIndices[theme] = parseInt(data.bg_index) || 0;
            renderAnniversary();
            applyBackground(theme);
        }).catch(function() {
            applyTheme('kuromi', true);
            renderAnniversary();
        });
    }

    // ── Background Image Cycling ──
    var bgMap = {
        kuromi: ['/icons/kuromi_bg_1.jpg', '/icons/kuromi_bg_2.png', '/icons/kuromi_bg_3.png', '/icons/kuromi_bg_4.jpg'],
        mymelody: ['/icons/mymelody_bg_1.jpg', '/icons/mymelody_bg_2.jpg', '/icons/mymelody_bg_3.jpg', '/icons/mymelody_bg_4.jpg', '/icons/mymelody_bg_5.jpg'],
        cinnamoroll: ['/icons/cinnamoroll_bg_1.jpg', '/icons/cinnamoroll_bg_2.png', '/icons/cinnamoroll_bg_3.jpg']
    };
    var bgIndices = { kuromi: 0, mymelody: 0, cinnamoroll: 0 };

    function applyBackground(theme) {
        var idx = bgIndices[theme] || 0;
        var bgUrl = bgMap[theme] ? bgMap[theme][idx] : '';
        document.getElementById('themeBgLayer').style.backgroundImage = bgUrl ? 'url(' + bgUrl + ')' : '';
    }

    function cycleBackground() {
        var theme = document.documentElement.getAttribute('data-theme') || 'kuromi';
        var list = bgMap[theme];
        if (!list) return;
        bgIndices[theme] = (bgIndices[theme] + 1) % list.length;
        applyBackground(theme);
        api.settings.set('bg_index', String(bgIndices[theme]));
        toast('背景已切换 (' + (bgIndices[theme] + 1) + '/' + list.length + ')');
    }

    // ── Anniversary ──
    function renderAnniversary() {
        if (anniLabel && anniDate) {
            var d = new Date(anniDate);
            var today = new Date();
            today.setHours(0,0,0,0);
            var days = Math.floor((today - d) / (1000*60*60*24));
            document.getElementById('anniversaryText').textContent = anniLabel;
            document.getElementById('anniversaryDays').textContent = days >= 0 ? '第 ' + (days + 1) + ' 天' : '还有 ' + (-days) + ' 天';
            document.getElementById('anniversarySet').textContent = '💝 修改';
        }
    }

    function openAnniversaryModal() {
        document.getElementById('anniversaryLabel').value = anniLabel;
        document.getElementById('anniversaryDate').value = anniDate;
        showModal('anniversary');
    }

    function saveAnniversary() {
        var label = document.getElementById('anniversaryLabel').value.trim() || '在一起的时光';
        var dateStr = document.getElementById('anniversaryDate').value;
        if (!dateStr) return;
        api.settings.set('anniversary_label', label);
        api.settings.set('anniversary_date', dateStr);
        anniLabel = label;
        anniDate = dateStr;
        renderAnniversary();
        closeModal();
        toast('纪念日已设置 💕');
    }

    // ── Theme ──
    function applyTheme(name, silent) {
        document.documentElement.setAttribute('data-theme', name);
        document.querySelectorAll('.theme-dot').forEach(function(btn) {
            btn.classList.toggle('active', btn.dataset.theme === name);
        });
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
            var style = getComputedStyle(document.documentElement);
            meta.content = style.getPropertyValue('--c-primary').trim();
        }
        applyBackground(name);
        if (!silent) toast('主题已切换 🎨');
    }

    function setTheme(name, silent) {
        api.settings.set('theme', name);
        applyTheme(name, silent);
    }

    // ── Period Tracker ──
    function loadPeriod() {
        api.period.analysis().then(function(data) {
            var el = document.getElementById('periodStatus');
            if (!data.has_data) {
                el.innerHTML = '<span class="period-icon">🩸</span> 点击记录经期信息';
            } else {
                var phaseEmoji = {period: '🔴', follicular: '🟢', ovulation: '⚪', luteal: '🟡', late: '🟤'};
                var emoji = phaseEmoji[data.phase] || '🩸';
                el.innerHTML = '<span class="period-icon">' + emoji + '</span>' +
                    data.phase_name + ' · 第' + data.days_since_last + '天 · ' +
                    (data.next_expected ? '预计' + data.next_expected : '');
            }
        }).catch(function() {});
    }

    function openPeriodModal() {
        api.period.analysis().then(function(data) {
            var analysisEl = document.getElementById('periodAnalysis');
            var historyEl = document.getElementById('periodHistory');
            document.getElementById('periodDate').value = '';

            if (!data.has_data) {
                analysisEl.innerHTML = '<div class="period-summary">📅 还没有经期记录<br><small>请在下方添加第一次记录的日期</small></div>';
            } else {
                var summary = '<div class="period-summary">';
                summary += '<div class="period-phase">当前阶段：<b>' + data.phase_name + '</b>（第' + data.days_since_last + '天）</div>';
                summary += '<div class="period-advice">💡 ' + data.advice + '</div>';

                // Detailed tips
                if (data.tips) {
                    summary += '<div class="period-tips">';
                    if (data.tips.diet) summary += '<div class="tip-row"><span class="tip-icon">🥗</span><div><b>饮食</b><br>' + data.tips.diet + '</div></div>';
                    if (data.tips.exercise) summary += '<div class="tip-row"><span class="tip-icon">🏃</span><div><b>运动</b><br>' + data.tips.exercise + '</div></div>';
                    if (data.tips.body) summary += '<div class="tip-row"><span class="tip-icon">🩺</span><div><b>身体</b><br>' + data.tips.body + '</div></div>';
                    if (data.tips.mood) summary += '<div class="tip-row"><span class="tip-icon">💆</span><div><b>情绪</b><br>' + data.tips.mood + '</div></div>';
                    if (data.tips.avoid) summary += '<div class="tip-row"><span class="tip-icon">⚠️</span><div><b>避免</b><br>' + data.tips.avoid + '</div></div>';
                    summary += '</div>';
                }

                if (data.avg_cycle) {
                    summary += '<div class="period-stats">';
                    summary += '<span>平均周期 <b>' + data.avg_cycle + '天</b></span>';
                    summary += '<span>规律性 <b>' + data.regularity + '</b></span>';
                    summary += '<span>预计下次 <b>' + data.next_expected + '</b></span>';
                    summary += '</div>';
                }
                if (data.cycle_history && data.cycle_history.length) {
                    summary += '<div class="period-cycles">';
                    data.cycle_history.forEach(function(c) {
                        summary += '<span class="cycle-chip">' + c.from + ' → ' + c.to + ' (' + c.days + '天)</span>';
                    });
                    summary += '</div>';
                }
                summary += '</div>';
                analysisEl.innerHTML = summary;
            }

            // History list
            api.period.records().then(function(records) {
                if (records.length === 0) {
                    historyEl.innerHTML = '';
                } else {
                    historyEl.innerHTML = '<div class="period-records-title">📋 历史记录</div>' +
                        records.map(function(r) {
                            return '<div class="period-record-item">' +
                                '<span>📅 ' + r.date + '</span>' +
                                '<button class="period-del" data-id="' + r.id + '">×</button></div>';
                        }).join('');
                    historyEl.querySelectorAll('.period-del').forEach(function(btn) {
                        btn.addEventListener('click', function(e) {
                            e.stopPropagation();
                            deletePeriod(parseInt(this.dataset.id));
                        });
                    });
                }
            });

            showModal('period');
        });
    }

    function savePeriod() {
        var dateVal = document.getElementById('periodDate').value;
        if (!dateVal) return toast('请选择日期');
        api.period.add(dateVal).then(function() {
            loadPeriod();
            openPeriodModal();
            toast('已记录 ✓');
        }).catch(function(e) {
            toast('该日期已有记录');
        });
    }

    function deletePeriod(id) {
        api.period.delete(id).then(function() {
            loadPeriod();
            openPeriodModal();
            toast('已删除');
        });
    }

    // ── Calorie Calculator ──
    function openCalorieModal() {
        plate = [];
        api.foods.categories().then(function(cats) {
            var sel = document.getElementById('foodCategory');
            sel.innerHTML = cats.map(function(c) { return '<option>' + c + '</option>'; }).join('');
        });
        api.foods.list().then(function(foods) {
            allFoods = foods;
            renderFoodList();
            renderPlate();
            document.getElementById('calorieStatus').textContent = '🍱 热量计算器 · 点击记录每餐热量';
        });
        api.presets.list().then(function(data) {
            presets = data.map(function(p) {
                return {id: p.id, name: p.name, items: JSON.parse(p.items)};
            });
            renderPresets();
        });
        showModal('calorie');
    }

    function renderFoodList() {
        var cat = document.getElementById('foodCategory').value;
        var search = document.getElementById('foodSearch').value.toLowerCase();
        var filtered = allFoods.filter(function(f) {
            var matchCat = cat === '全部' || f.category === cat;
            var matchSearch = !search || f.name.toLowerCase().includes(search);
            return matchCat && matchSearch;
        });

        var list = document.getElementById('foodList');
        list.innerHTML = filtered.map(function(f) {
            return '<div class="food-item" data-name="' + f.name + '">' +
                '<div class="food-item-info">' +
                '<span class="food-item-name">' + f.name + '</span>' +
                '<span class="food-item-cal">' + f.cal_per_100g + '千卡/100g</span>' +
                '</div>' +
                '<span class="food-item-add">＋</span></div>';
        }).join('');

        list.querySelectorAll('.food-item').forEach(function(el) {
            el.addEventListener('click', function() {
                var name = this.dataset.name;
                var food = allFoods.find(function(f) { return f.name === name; });
                if (food) {
                    plate.push({name: food.name, grams: food.typical, cal_per_100g: food.cal_per_100g});
                    renderPlate();
                }
            });
        });
    }

    function renderPlate() {
        var plateEl = document.getElementById('caloriePlate');
        var totalEl = document.getElementById('calorieTotal');
        if (plate.length === 0) {
            plateEl.innerHTML = '<div class="plate-empty">👆 点击上方食物添加到餐盘</div>';
            totalEl.innerHTML = '';
        } else {
            var totalCal = 0;
            plateEl.innerHTML = plate.map(function(item, i) {
                var cal = Math.round(item.cal_per_100g * item.grams / 100);
                totalCal += cal;
                return '<div class="plate-item">' +
                    '<span class="plate-name">' + item.name + '</span>' +
                    '<input class="plate-grams" type="number" value="' + item.grams + '" min="10" max="2000" data-idx="' + i + '">' +
                    '<span class="plate-unit">g</span>' +
                    '<span class="plate-cal">' + cal + '千卡</span>' +
                    '<button class="plate-del" data-idx="' + i + '">×</button></div>';
            }).join('');
            totalEl.innerHTML = '<div class="total-line">🔥 本餐合计：<b>' + totalCal + '千卡</b></div>';

            plateEl.querySelectorAll('.plate-grams').forEach(function(inp) {
                inp.addEventListener('input', function() {
                    var idx = parseInt(this.dataset.idx);
                    plate[idx].grams = parseInt(this.value) || 0;
                    renderPlate();
                });
            });
            plateEl.querySelectorAll('.plate-del').forEach(function(btn) {
                btn.addEventListener('click', function() {
                    plate.splice(parseInt(this.dataset.idx), 1);
                    renderPlate();
                });
            });
        }
    }

    function clearPlate() {
        plate = [];
        renderPlate();
        toast('已清空');
    }

    function renderPresets() {
        var el = document.getElementById('caloriePresets');
        if (presets.length === 0) {
            el.innerHTML = '';
            return;
        }
        el.innerHTML = '<div class="presets-title">💾 我的套餐</div>' + presets.map(function(p, i) {
            return '<div class="preset-item">' +
                '<span class="preset-load" data-idx="' + i + '">📋 ' + p.name + '（' + p.items.length + '种食物）</span>' +
                '<button class="preset-del" data-idx="' + i + '">×</button></div>';
        }).join('');

        el.querySelectorAll('.preset-load').forEach(function(span) {
            span.addEventListener('click', function() {
                var p = presets[parseInt(this.dataset.idx)];
                plate = JSON.parse(JSON.stringify(p.items));
                renderPlate();
                toast('已加载套餐：' + p.name);
            });
        });
        el.querySelectorAll('.preset-del').forEach(function(btn) {
            btn.addEventListener('click', function() {
                var idx = parseInt(this.dataset.idx);
                var p = presets[idx];
                api.presets.delete(p.id).then(function() {
                    presets.splice(idx, 1);
                    renderPresets();
                    toast('已删除');
                });
            });
        });
    }

    function savePreset() {
        var name = document.getElementById('presetName').value.trim();
        if (!name) return toast('请输入套餐名称');
        if (plate.length === 0) return toast('请先添加食物');
        var items = JSON.parse(JSON.stringify(plate));
        api.presets.create(name, items).then(function(created) {
            presets.push({id: created.id, name: created.name, items: JSON.parse(created.items)});
            document.getElementById('presetName').value = '';
            renderPresets();
            toast('套餐已保存 💾');
        });
    }

    // ── Modal ──
    function showModal(type) {
        document.getElementById('modalOverlay').style.display = 'flex';
        document.getElementById('todoModal').style.display = type === 'todo' ? 'block' : 'none';
        document.getElementById('courseModal').style.display = type === 'course' ? 'block' : 'none';
        document.getElementById('anniversaryModal').style.display = type === 'anniversary' ? 'block' : 'none';
        document.getElementById('periodModal').style.display = type === 'period' ? 'block' : 'none';
        document.getElementById('calorieModal').style.display = type === 'calorie' ? 'block' : 'none';
        document.getElementById('wheelModal').style.display = type === 'wheel' ? 'block' : 'none';
    }

    function closeModal() {
        document.getElementById('modalOverlay').style.display = 'none';
        document.getElementById('todoModal').style.display = 'none';
        document.getElementById('courseModal').style.display = 'none';
        document.getElementById('anniversaryModal').style.display = 'none';
        document.getElementById('periodModal').style.display = 'none';
        document.getElementById('calorieModal').style.display = 'none';
        document.getElementById('wheelModal').style.display = 'none';
        editingTodoId = null;
        editingCourseId = null;
    }

    // ── Wheel ──
    var wheelColors = [
        '#FF6B6B','#FF8E72','#FFB347','#F9CA24','#A0D468','#4FC3F7','#7986CB','#BA68C8',
        '#F06292','#E57373','#FFD54F','#AED581','#64B5F6','#9575CD','#F48FB1','#FFCC80',
        '#81C784','#4DD0E1','#7E57C2','#FF8A65'
    ];

    function loadWheelMini() {
        api.wheel.spin(8).then(function(data) {
            var canvas = document.getElementById('wheelMini');
            if (data.candidates && data.candidates.length) {
                drawWheelSegments(canvas, data.candidates, null);
            }
        }).catch(function() {});
    }

    function openWheelModal() {
        wheelSpinning = false;
        wheelResultItem = null;
        document.getElementById('wheelResult').textContent = '';
        document.getElementById('wheelResult').classList.remove('show');
        document.getElementById('wheelSpinBtn').disabled = false;
        document.getElementById('wheelNewName').value = '';

        api.wheel.list().then(function(items) {
            wheelItems = items;
            loadWheelCats();
            loadWheelCandidates();
            renderWheelList();
            loadWheelCatalog();
        });
        showModal('wheel');
    }

    function loadWheelCats() {
        var cats = [];
        wheelItems.forEach(function(item) {
            if (item.category && cats.indexOf(item.category) === -1) {
                cats.push(item.category);
            }
        });
        cats.sort();
        wheelCats = cats;

        var newCatSel = document.getElementById('wheelNewCategory');
        newCatSel.innerHTML = cats.map(function(c) { return '<option>' + c + '</option>'; }).join('');

        var filterSel = document.getElementById('wheelCatFilter');
        filterSel.innerHTML = '<option value="全部">全部</option>' + cats.map(function(c) { return '<option>' + c + '</option>'; }).join('');

        var spinCatSel = document.getElementById('wheelSpinCategory');
        var currentVal = spinCatSel.value;
        spinCatSel.innerHTML = '<option value="">全部</option>' + cats.map(function(c) { return '<option' + (c === currentVal ? ' selected' : '') + '>' + c + '</option>'; }).join('');
    }

    function loadWheelCandidates() {
        var cat = document.getElementById('wheelSpinCategory').value;
        api.wheel.spin(20, cat).then(function(data) {
            if (data.candidates && data.candidates.length) {
                wheelCandidates = data.candidates;
                wheelResultItem = data.result;
                drawWheelSegments(document.getElementById('wheelCanvas'), wheelCandidates, null);
            } else {
                var canvas = document.getElementById('wheelCanvas');
                var ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                document.getElementById('wheelResult').textContent = '该类别没有菜品，请先添加';
            }
        }).catch(function() {});
    }

    function drawWheelSegments(canvas, items, highlightId) {
        var ctx = canvas.getContext('2d');
        var w = canvas.width;
        var h = canvas.height;
        var cx = w / 2;
        var cy = h / 2;
        var r = Math.min(cx, cy) - 4;
        var n = items.length;
        var anglePer = (2 * Math.PI) / n;

        ctx.clearRect(0, 0, w, h);

        for (var i = 0; i < n; i++) {
            var startAngle = i * anglePer;
            var endAngle = startAngle + anglePer;
            var color = wheelColors[i % wheelColors.length];

            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, r, startAngle, endAngle);
            ctx.closePath();
            ctx.fillStyle = highlightId && items[i].id === highlightId ? '#FFF' : color;
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.3)';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Text
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(startAngle + anglePer / 2);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
            ctx.shadowColor = 'rgba(0,0,0,0.4)';
            ctx.shadowBlur = 2;
            var name = items[i].name;
            if (name.length > 5) name = name.slice(0, 5) + '..';
            ctx.fillText(name, r - 8, 4);
            ctx.restore();
        }

        // Center circle
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.22, 0, 2 * Math.PI);
        var themeColor = getComputedStyle(document.documentElement).getPropertyValue('--c-primary').trim() || '#7A3FF2';
        ctx.fillStyle = themeColor;
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🎡', cx, cy);
    }

    function spinWheel() {
        if (wheelSpinning) return;
        wheelSpinning = true;
        document.getElementById('wheelResult').textContent = '';
        document.getElementById('wheelResult').classList.remove('show');
        document.getElementById('wheelSpinBtn').disabled = true;

        var cat = document.getElementById('wheelSpinCategory').value;
        api.wheel.spin(20, cat).then(function(data) {
            if (!data.candidates || !data.candidates.length) {
                wheelSpinning = false;
                document.getElementById('wheelSpinBtn').disabled = false;
                return;
            }
            wheelCandidates = data.candidates;
            wheelResultItem = data.result;

            var canvas = document.getElementById('wheelCanvas');
            var resultIdx = -1;
            for (var i = 0; i < wheelCandidates.length; i++) {
                if (wheelCandidates[i].id === wheelResultItem.id) {
                    resultIdx = i;
                    break;
                }
            }

            var n = wheelCandidates.length;
            var anglePer = (2 * Math.PI) / n;
            // Center of the result segment
            var targetSegCenter = resultIdx * anglePer + anglePer / 2;
            // We want this segment to be at the top (-PI/2)
            var finalAngle = -Math.PI / 2 - targetSegCenter;
            // Normalize to ensure it's a forward rotation
            while (finalAngle < 0) finalAngle += 2 * Math.PI;
            var totalSpin = finalAngle + (5 + Math.floor(Math.random() * 4)) * 2 * Math.PI;

            var startAngle = 0;
            var duration = 4000 + Math.random() * 1000;
            var startTime = performance.now();

            function animate(now) {
                var elapsed = now - startTime;
                var progress = Math.min(elapsed / duration, 1.0);
                // Ease-out cubic
                var eased = 1 - Math.pow(1 - progress, 3);
                var currentAngle = startAngle + totalSpin * eased;

                var ctx = canvas.getContext('2d');
                var w = canvas.width, h = canvas.height;
                var cx = w / 2, cy = h / 2, r = Math.min(cx, cy) - 4;
                var nItems = wheelCandidates.length;
                var ap = (2 * Math.PI) / nItems;

                ctx.clearRect(0, 0, w, h);

                for (var i = 0; i < nItems; i++) {
                    var segStart = i * ap + currentAngle;
                    var segEnd = segStart + ap;
                    var color = wheelColors[i % wheelColors.length];
                    var isResult = wheelCandidates[i].id === wheelResultItem.id && progress > 0.85;

                    ctx.beginPath();
                    ctx.moveTo(cx, cy);
                    ctx.arc(cx, cy, r, segStart, segEnd);
                    ctx.closePath();
                    ctx.fillStyle = isResult ? '#FFD700' : color;
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
                    ctx.lineWidth = 2;
                    ctx.stroke();

                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.rotate(segStart + ap / 2);
                    ctx.textAlign = 'right';
                    ctx.fillStyle = isResult && progress > 0.9 ? '#333' : '#fff';
                    ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
                    ctx.shadowColor = 'rgba(0,0,0,0.4)';
                    ctx.shadowBlur = 2;
                    var name = wheelCandidates[i].name;
                    if (name.length > 5) name = name.slice(0, 5) + '..';
                    ctx.fillText(name, r - 8, 4);
                    ctx.restore();
                }

                // Center circle
                ctx.beginPath();
                ctx.arc(cx, cy, r * 0.22, 0, 2 * Math.PI);
                var themeColor = getComputedStyle(document.documentElement).getPropertyValue('--c-primary').trim() || '#7A3FF2';
                ctx.fillStyle = themeColor;
                ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 13px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('🎡', cx, cy);

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    // Final draw with highlight
                    drawWheelSegments(canvas, wheelCandidates, wheelResultItem.id);
                    var resultEl = document.getElementById('wheelResult');
                    resultEl.textContent = '🎉 ' + wheelResultItem.name + ' 🎉';
                    resultEl.classList.add('show');
                    document.getElementById('wheelCardSub').textContent = '今天吃：' + wheelResultItem.name;
                    wheelSpinning = false;
                    document.getElementById('wheelSpinBtn').disabled = false;
                }
            }

            requestAnimationFrame(animate);
        }).catch(function() {
            wheelSpinning = false;
            document.getElementById('wheelSpinBtn').disabled = false;
            toast('加载失败，请重试');
        });
    }

    function addWheelItem() {
        var name = document.getElementById('wheelNewName').value.trim();
        if (!name) return toast('请输入菜品名称');
        var cat = document.getElementById('wheelNewCategory').value || '其他';
        api.wheel.add(name, cat).then(function(data) {
            if (data.ok) {
                wheelItems.push(data.item);
                document.getElementById('wheelNewName').value = '';
                loadWheelCats();
                loadWheelCandidates();
                renderWheelList();
                toast('已添加：' + name);
            } else {
                toast(data.detail || '添加失败');
            }
        });
    }

    function deleteWheelItem(id) {
        api.wheel.delete(id).then(function(data) {
            if (data.ok) {
                wheelItems = wheelItems.filter(function(item) { return item.id !== id; });
                wheelCandidates = wheelCandidates.filter(function(item) { return item.id !== id; });
                loadWheelCats();
                loadWheelCandidates();
                renderWheelList();
                toast('已删除');
            }
        });
    }

    function renderWheelList() {
        var cat = document.getElementById('wheelCatFilter').value;
        var search = document.getElementById('wheelSearch').value.toLowerCase();
        var filtered = wheelItems.filter(function(item) {
            var matchCat = cat === '全部' || item.category === cat;
            var matchSearch = !search || item.name.toLowerCase().indexOf(search) >= 0;
            return matchCat && matchSearch;
        });

        var list = document.getElementById('wheelItemList');
        list.innerHTML = filtered.map(function(item) {
            return '<div class="wheel-list-item">' +
                '<span class="wheel-list-name">' + esc(item.name) + '</span>' +
                '<span class="wheel-list-cat">' + esc(item.category) + '</span>' +
                '<button class="wheel-list-del" data-id="' + item.id + '">×</button></div>';
        }).join('');

        list.querySelectorAll('.wheel-list-del').forEach(function(btn) {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                deleteWheelItem(parseInt(this.dataset.id));
            });
        });

        // Refresh catalog to update "added" states
        if (wheelCatalogData) renderWheelCatalog();
    }

    function toggleWheelCatalog() {
        var el = document.getElementById('wheelCatalog');
        el.classList.toggle('open');
    }

    function loadWheelCatalog() {
        if (wheelCatalogData) { renderWheelCatalog(); return; }
        api.wheel.catalog().then(function(data) {
            wheelCatalogData = data;
            if (data.categories && data.categories.length) {
                wheelCatalogCat = data.categories[0];
            }
            renderWheelCatalog();
            // Auto-open catalog if wheel is empty
            if (wheelItems.length === 0) {
                document.getElementById('wheelCatalog').classList.add('open');
            }
        });
    }

    function renderWheelCatalog() {
        if (!wheelCatalogData) return;
        var data = wheelCatalogData;
        var addedNames = {};
        wheelItems.forEach(function(item) { addedNames[item.name] = true; });

        // Category tabs
        var catsEl = document.getElementById('wheelCatalogCats');
        catsEl.innerHTML = data.categories.map(function(c) {
            return '<span class="wheel-catalog-cat-chip' + (c === wheelCatalogCat ? ' active' : '') + '" data-cat="' + c + '">' + c + '</span>';
        }).join('');
        catsEl.querySelectorAll('.wheel-catalog-cat-chip').forEach(function(chip) {
            chip.addEventListener('click', function() {
                wheelCatalogCat = this.dataset.cat;
                renderWheelCatalog();
            });
        });

        // Items for selected category
        var itemsEl = document.getElementById('wheelCatalogItems');
        var catItems = data.items[wheelCatalogCat] || [];
        itemsEl.innerHTML = catItems.map(function(name) {
            var added = addedNames[name];
            return '<span class="wheel-catalog-item' + (added ? ' added' : '') + '" data-name="' + name + '">' +
                name + (added ? ' ✓' : ' +') + '</span>';
        }).join('');
        itemsEl.querySelectorAll('.wheel-catalog-item:not(.added)').forEach(function(item) {
            item.addEventListener('click', function() {
                quickAddFromCatalog(this.dataset.name, wheelCatalogCat);
            });
        });
    }

    function quickAddFromCatalog(name, category) {
        api.wheel.add(name, category).then(function(data) {
            if (data.ok) {
                wheelItems.push(data.item);
                loadWheelCats();
                loadWheelCandidates();
                renderWheelList();
                renderWheelCatalog();
                toast('已添加：' + name);
            } else {
                toast(data.detail || '添加失败');
            }
        });
    }

    // ── Toast ──
    var toastTimer;
    function toast(msg) {
        var el = document.getElementById('toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function() { el.classList.remove('show'); }, 2000);
    }

    // ── Start ──
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
