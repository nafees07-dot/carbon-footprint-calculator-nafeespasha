(function () {
  angular.module('carbonApp', ['ngRoute']).config(['$routeProvider', function ($routeProvider) {
    $routeProvider
      .when('/calc', {
        template: document.getElementById('calcTemplate') ? document.getElementById('calcTemplate').innerHTML : '<div></div>',
        controller: 'HubController',
        controllerAs: 'hub'
      })
      .when('/dashboard', {
        template: document.getElementById('dashboardTemplate') ? document.getElementById('dashboardTemplate').innerHTML : '<div></div>',
        controller: 'HubController',
        controllerAs: 'hub'
      })
      .when('/profile', {
        template: document.getElementById('profileTemplate') ? document.getElementById('profileTemplate').innerHTML : '<div></div>',
        controller: 'HubController',
        controllerAs: 'hub'
      })
      .otherwise({ redirectTo: '/calc' });
  }]);

  angular.module('carbonApp').factory('ApiService', ['$http', '$q', '$timeout', function ($http, $q, $timeout) {
    var base = '';
    var useDemo = true; // Set to false when backend is deployed

    function getUsers() {
      var stored = localStorage.getItem('carbonUsers');
      return stored ? JSON.parse(stored) : {};
    }

    function saveUsers(users) {
      localStorage.setItem('carbonUsers', JSON.stringify(users));
    }

    function getEmissions() {
      var stored = localStorage.getItem('carbonEmissions');
      return stored ? JSON.parse(stored) : {};
    }

    function saveEmissions(emissions) {
      localStorage.setItem('carbonEmissions', JSON.stringify(emissions));
    }

    function safeUrl(path) {
      return base + path;
    }

    return {
      login: function (payload) {
        if (useDemo) {
          var users = getUsers();
          if (users[payload.username] && users[payload.username].password === payload.password) {
            return $q.when({ data: { success: true, userId: payload.username, username: payload.username, email: users[payload.username].email } });
          }
          return $q.reject({ data: { message: 'Invalid credentials.' } });
        }
        return $http.post(safeUrl('/login'), payload);
      },
      register: function (payload) {
        if (useDemo) {
          var users = getUsers();
          if (users[payload.username]) {
            return $q.reject({ data: { message: 'Username already taken.' } });
          }
          if (Object.keys(users).some(function(u) { return users[u].email === payload.email; })) {
            return $q.reject({ data: { message: 'Email already registered.' } });
          }
          users[payload.username] = { email: payload.email, password: payload.password };
          saveUsers(users);
          return $q.when({ data: { success: true, userId: payload.username, username: payload.username, email: payload.email } });
        }
        return $http.post(safeUrl('/register'), payload);
      },
      checkDuplicate: function (payload) {
        if (useDemo) {
          var emissions = getEmissions();
          var key = payload.userId + '_' + payload.year + '_' + payload.month;
          return $q.when({ data: { exists: !!emissions[key] } });
        }
        return $http.post(safeUrl('/checkDuplicate'), payload);
      },
      saveEmission: function (payload) {
        if (useDemo) {
          var emissions = getEmissions();
          var key = payload.userId + '_' + payload.year + '_' + payload.month;
          emissions[key] = payload;
          saveEmissions(emissions);
          return $q.when({ data: { success: true } });
        }
        return $http.post(safeUrl('/saveEmission'), payload);
      },
      getUserData: function (userId) {
        if (useDemo) {
          var users = getUsers();
          var emissions = getEmissions();
          var userEmissions = [];
          Object.keys(emissions).forEach(function(k) {
            if (emissions[k].userId === userId) {
              userEmissions.push(emissions[k]);
            }
          });
          var averageFuel = 0, averageDistance = 0, averageElectricity = 0;
          if (userEmissions.length) {
            userEmissions.forEach(function(e) { averageFuel += e.fuel; averageDistance += e.distance; averageElectricity += e.electricity; });
            averageFuel /= userEmissions.length;
            averageDistance /= userEmissions.length;
            averageElectricity /= userEmissions.length;
          }
          var reductionRate = 0;
          if (userEmissions.length > 1) {
            var prev = userEmissions[userEmissions.length - 2].totalCO2;
            var curr = userEmissions[userEmissions.length - 1].totalCO2;
            reductionRate = ((prev - curr) / prev) * 100;
          }
          return $q.when({ data: { records: userEmissions, reductionRate: reductionRate, averageFuel: averageFuel, averageDistance: averageDistance, averageElectricity: averageElectricity } });
        }
        return $http.get(safeUrl('/getUserData'), { params: { userId: userId } });
      },
      getMonthlyData: function (userId, year, month) {
        if (useDemo) {
          var emissions = getEmissions();
          var records = [];
          Object.keys(emissions).forEach(function(k) {
            var e = emissions[k];
            if (e.userId === userId && e.year === year && (month === 'All' || e.month === month)) {
              records.push(e);
            }
          });
          return $q.when({ data: { records: records } });
        }
        return $http.get(safeUrl('/getMonthlyData'), { params: { userId: userId, year: year, month: month } });
      },
      getYearlyData: function (userId) {
        if (useDemo) {
          var emissions = getEmissions();
          var records = [];
          var years = [];
          Object.keys(emissions).forEach(function(k) {
            var e = emissions[k];
            if (e.userId === userId) {
              records.push(e);
              if (years.indexOf(e.year) < 0) years.push(e.year);
            }
          });
          return $q.when({ data: { records: records, years: years } });
        }
        return $http.get(safeUrl('/getYearlyData'), { params: { userId: userId } });
      }
    };
  }]);

  angular.module('carbonApp').controller('AuthController', ['ApiService', '$window', '$timeout', function (ApiService, $window, $timeout) {
    var vm = this;
    vm.mode = 'login';
    vm.signupStep = 1;
    vm.message = '';
    vm.error = false;
    vm.signupEmail = '';
    vm.emailSecret = '';
    vm.username = '';
    vm.password = '';
    vm.confirmPassword = '';
    vm.showEmailSecret = false;
    vm.showPassword = false;
    vm.showConfirmPassword = false;

    vm.setMode = function (mode) {
      vm.mode = mode;
      vm.message = '';
      vm.error = false;
      vm.signupStep = 1;
      vm.username = '';
      vm.password = '';
      vm.confirmPassword = '';
      vm.signupEmail = '';
      vm.emailSecret = '';
      vm.showEmailSecret = false;
      vm.showPassword = false;
      vm.showConfirmPassword = false;
    };

    vm.toggleEmailSecretVisibility = function () {
      vm.showEmailSecret = !vm.showEmailSecret;
    };

    vm.togglePasswordVisibility = function () {
      vm.showPassword = !vm.showPassword;
    };

    vm.toggleConfirmPasswordVisibility = function () {
      vm.showConfirmPassword = !vm.showConfirmPassword;
    };

    vm.submit = function () {
      vm.message = '';
      vm.error = false;

      if (vm.mode === 'login') {
        if (!vm.username || !vm.password) {
          vm.error = true;
          vm.message = 'Please provide both username and password.';
          return;
        }

        ApiService.login({ username: vm.username.trim(), password: vm.password })
          .then(function (response) {
            var data = response.data;
            $window.sessionStorage.setItem('carbonUser', JSON.stringify(data));
            $window.location.href = 'hub.html';
          })
          .catch(function (error) {
            vm.error = true;
            vm.message = (error.data && error.data.message) || 'Login failed. Check your credentials.';
          });
        return;
      }

      if (vm.mode === 'signup') {
        if (vm.signupStep === 1) {
          if (!vm.signupEmail || !vm.emailSecret || vm.emailSecret.length < 5) {
            vm.error = true;
            vm.message = 'Please provide a valid email and verification password.';
            return;
          }
          vm.error = false;
          vm.message = 'Email verified successfully. Now create your username and password.';
          vm.signupStep = 2;
          return;
        }

        if (vm.signupStep === 2) {
          if (!vm.username || !vm.password || !vm.confirmPassword) {
            vm.error = true;
            vm.message = 'All fields are required for signup.';
            return;
          }
          if (vm.password !== vm.confirmPassword) {
            vm.error = true;
            vm.message = 'Passwords do not match.';
            return;
          }
          if (vm.password.length < 6) {
            vm.error = true;
            vm.message = 'Password must be at least 6 characters.';
            return;
          }

          ApiService.register({ email: vm.signupEmail.trim(), username: vm.username.trim(), password: vm.password })
            .then(function (response) {
              var payload = response.data;
              $window.sessionStorage.setItem('carbonUser', JSON.stringify(payload));
              vm.message = 'Account created successfully! Redirecting...';
              $timeout(function () {
                $window.location.href = 'hub.html';
              }, 1200);
            })
            .catch(function (error) {
              vm.error = true;
              vm.message = (error.data && error.data.message) || 'Registration failed.';
            });
        }
      }
    };
  }]);

  angular.module('carbonApp').controller('HubController', ['$scope', '$location', '$window', '$timeout', 'ApiService', function ($scope, $location, $window, $timeout, ApiService) {
    var vm = this;
    vm.user = null;
    vm.section = 'calc';
    vm.months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    vm.calc = { fuel: '', distance: '', electricity: '', month: 'January', year: new Date().getFullYear() };
    vm.calcMessage = '';
    vm.dashboard = { years: [], monthOptions: ['All'], year: new Date().getFullYear(), month: 'All', records: [], totalEmissions: 0, averageEmissions: 0, recordCount: 0, selectedMonthRecord: {} };
    vm.profile = { reductionRate: 0, savedRecords: 0, averageFuel: 0, averageDistance: 0, averageElectricity: 0 };
    vm.chartInstances = {};

    vm.init = function () {
      var sessionData = $window.sessionStorage.getItem('carbonUser');
      if (!sessionData) {
        $window.location.href = 'index.html';
        return;
      }
      vm.user = JSON.parse(sessionData);
      vm.section = $location.path().replace('/', '') || 'calc';
      vm.navigate(vm.section);
      vm.loadDashboardData();
      vm.loadProfileData();
    };

    vm.go = function (section) {
      vm.navigate(section);
      $location.path('/' + section);
    };

    vm.navigate = function (section) {
      vm.section = section;
      if (section === 'dashboard') {
        vm.loadDashboardData();
      }
      if (section === 'profile') {
        vm.loadProfileData();
      }
    };

    vm.openResults = function () {
      $window.location.href = 'results.html';
    };

    vm.logout = function () {
      $window.sessionStorage.removeItem('carbonUser');
      $window.location.href = 'index.html';
    };

    vm.submitEmission = function () {
      vm.calcMessage = '';

      // Check for negative values first
      var negativeFields = [];
      var fuelVal = parseFloat(vm.calc.fuel);
      var distanceVal = parseFloat(vm.calc.distance);
      var electricityVal = parseFloat(vm.calc.electricity);

      // Check if values are valid numbers and negative
      if (!isNaN(fuelVal) && fuelVal < 0) {
        negativeFields.push('Fuel');
      }
      if (!isNaN(distanceVal) && distanceVal < 0) {
        negativeFields.push('Travel');
      }
      if (!isNaN(electricityVal) && electricityVal < 0) {
        negativeFields.push('Electricity');
      }

      if (negativeFields.length > 0) {
        if (negativeFields.length === 1) {
          vm.calcMessage = negativeFields[0] + ' value cannot be negative. Please enter zero or a positive number.';
        } else if (negativeFields.length === 2) {
          vm.calcMessage = negativeFields[0] + ' and ' + negativeFields[1] + ' values cannot be negative. Please enter zero or positive numbers.';
        } else {
          vm.calcMessage = 'Negative values are not allowed. Please enter zero or positive numbers for Fuel, Travel, and Electricity.';
        }
        return;
      }

      // Check for empty or invalid values
      var missingFields = [];
      if (vm.calc.fuel === '' || vm.calc.fuel === null || vm.calc.fuel === undefined) {
        missingFields.push('Fuel');
      }
      if (vm.calc.distance === '' || vm.calc.distance === null || vm.calc.distance === undefined) {
        missingFields.push('Travel');
      }
      if (vm.calc.electricity === '' || vm.calc.electricity === null || vm.calc.electricity === undefined) {
        missingFields.push('Electricity');
      }

      // Generate appropriate error message
      if (missingFields.length > 0) {
        if (missingFields.length === 3) {
          vm.calcMessage = 'Data is not entered. Please fill in all fields.';
        } else if (missingFields.length === 1) {
          vm.calcMessage = missingFields[0] + ' data is not given. Please enter a value.';
        } else {
          var lastField = missingFields.pop();
          vm.calcMessage = missingFields.join(', ') + ' and ' + lastField + ' data is not given. Please enter values.';
        }
        return;
      }

      var emissionPayload = {
        userId: vm.user.userId,
        year: vm.calc.year,
        month: vm.calc.month,
        monthIndex: vm.months.indexOf(vm.calc.month),
        fuel: parseFloat(vm.calc.fuel),
        distance: parseFloat(vm.calc.distance),
        electricity: parseFloat(vm.calc.electricity)
      };
      emissionPayload.totalCO2 = parseFloat((emissionPayload.fuel * 2.31 + emissionPayload.distance * 0.12 + emissionPayload.electricity * 0.85).toFixed(2));

      ApiService.checkDuplicate({ userId: emissionPayload.userId, year: emissionPayload.year, month: emissionPayload.month })
        .then(function (response) {
          if (response.data.exists) {
            vm.calcMessage = 'Data already exists for this month. Please select a different month.';
            return;
          }
          return ApiService.saveEmission(emissionPayload);
        })
        .then(function (response) {
          if (response && response.data && response.data.success) {
            vm.calcMessage = 'Monthly emission saved successfully! Redirecting to results...';
            $timeout(function () {
              $window.location.href = 'results.html';
            }, 900);
          }
        })
        .catch(function (error) {
          vm.calcMessage = (error.data && error.data.message) || 'Unable to save emission. Please try again.';
        });
    };

    vm.loadDashboardData = function () {
      ApiService.getYearlyData(vm.user.userId)
        .then(function (response) {
          var data = response.data;
          vm.dashboard.years = data.years && data.years.length ? data.years : [new Date().getFullYear()];
          if (vm.dashboard.years.indexOf(vm.dashboard.year) < 0) {
            vm.dashboard.year = vm.dashboard.years[vm.dashboard.years.length - 1];
          }
          vm.dashboard.monthOptions = ['All'].concat(vm.months);
          vm.dashboard.records = data.records || [];
          vm.dashboard.recordCount = vm.dashboard.records.length;
          vm.updateDashboard();
          vm.renderDashboardCharts();
        })
        .catch(function () {
          vm.dashboard.recordCount = 0;
          vm.dashboard.totalEmissions = 0;
          vm.dashboard.averageEmissions = 0;
          vm.dashboard.selectedMonthRecord = {};
        });
    };

    vm.updateDashboard = function () {
      var filtered = vm.dashboard.records.filter(function (record) {
        return record.year === vm.dashboard.year && (vm.dashboard.month === 'All' || record.month === vm.dashboard.month);
      });
      vm.dashboard.totalEmissions = filtered.reduce(function (sum, item) {
        return sum + item.totalCO2;
      }, 0);
      vm.dashboard.recordCount = filtered.length;
      vm.dashboard.averageEmissions = vm.dashboard.recordCount ? vm.dashboard.totalEmissions / vm.dashboard.recordCount : 0;
      vm.dashboard.selectedMonthRecord = filtered.length
        ? filtered[filtered.length - 1]
        : { message: 'No data available for this selection.', fuel: 0, distance: 0, electricity: 0, totalCO2: 0 };
      $timeout(vm.renderDashboardCharts, 100);
    };

    vm.loadProfileData = function () {
      ApiService.getUserData(vm.user.userId)
        .then(function (response) {
          var profile = response.data;
          vm.profile.reductionRate = profile.reductionRate || 0;
          vm.profile.savedRecords = profile.records ? profile.records.length : 0;
          vm.profile.averageFuel = profile.averageFuel || 0;
          vm.profile.averageDistance = profile.averageDistance || 0;
          vm.profile.averageElectricity = profile.averageElectricity || 0;
          $timeout(vm.renderProfileChart, 120);
        })
        .catch(function () {
          vm.profile = { reductionRate: 0, savedRecords: 0, averageFuel: 0, averageDistance: 0, averageElectricity: 0 };
        });
    };

    vm.renderDashboardCharts = function () {
      var months = vm.months;
      var year = vm.dashboard.year;
      var records = vm.dashboard.records.filter(function (item) {
        return item.year === year;
      });
      var totalsByMonth = months.map(function (label) {
        var found = records.find(function (entry) {
          return entry.month === label;
        });
        return found ? found.totalCO2 : 0;
      });
      var yearlyTotals = vm.dashboard.years.map(function (value) {
        return vm.dashboard.records
          .filter(function (entry) {
            return entry.year === value;
          })
          .reduce(function (sum, item) {
            return sum + item.totalCO2;
          }, 0);
      });

      if (vm.chartInstances.dashboardMonthly) {
        vm.chartInstances.dashboardMonthly.destroy();
      }
      if (vm.chartInstances.dashboardYearly) {
        vm.chartInstances.dashboardYearly.destroy();
      }

      var ctxMonthly = document.getElementById('dashboardMonthlyChart');
      if (ctxMonthly && typeof Chart !== 'undefined') {
        vm.chartInstances.dashboardMonthly = new Chart(ctxMonthly, {
          type: 'line',
          data: {
            labels: months,
            datasets: [
              {
                label: 'CO2 per month',
                data: totalsByMonth,
                borderColor: '#62d2a2',
                backgroundColor: 'rgba(98, 210, 162, 0.22)',
                tension: 0.35,
                fill: true,
                pointRadius: 4
              }
            ]
          },
          options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: '#d9e5db' } },
              y: { ticks: { color: '#d9e5db' } }
            }
          }
        });
      }

      var ctxYearly = document.getElementById('dashboardYearlyChart');
      if (ctxYearly && typeof Chart !== 'undefined') {
        vm.chartInstances.dashboardYearly = new Chart(ctxYearly, {
          type: 'line',
          data: {
            labels: vm.dashboard.years,
            datasets: [
              {
                label: 'Yearly total CO2',
                data: yearlyTotals,
                borderColor: '#f8fafc',
                backgroundColor: 'rgba(248, 250, 252, 0.18)',
                tension: 0.35,
                fill: true,
                pointRadius: 4
              }
            ]
          },
          options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: '#d9e5db' } },
              y: { ticks: { color: '#d9e5db' } }
            }
          }
        });
      }
    };

    vm.renderProfileChart = function () {
      var values = [vm.profile.averageFuel, vm.profile.averageDistance, vm.profile.averageElectricity];
      var total = values.reduce(function(a, b) { return a + b; }, 0);

      // Calculate percentages
      var percentages = values.map(function(value) {
        return total > 0 ? ((value / total) * 100).toFixed(1) : 0;
      });

      if (vm.chartInstances.profilePie) {
        vm.chartInstances.profilePie.destroy();
      }
      var ctx = document.getElementById('profilePieChart');
      if (ctx && typeof Chart !== 'undefined') {
        vm.chartInstances.profilePie = new Chart(ctx, {
          type: 'pie',
          data: {
            labels: [
              'Fuel (' + percentages[0] + '%)',
              'Travel (' + percentages[1] + '%)',
              'Electricity (' + percentages[2] + '%)'
            ],
            datasets: [{
              data: values,
              backgroundColor: [
                'rgba(98, 210, 162, 0.8)',    // Mint green for Fuel
                'rgba(125, 211, 252, 0.8)',   // Sky blue for Travel
                'rgba(249, 168, 212, 0.8)'    // Pink for Electricity
              ],
              borderColor: [
                'rgba(98, 210, 162, 1)',
                'rgba(125, 211, 252, 1)',
                'rgba(249, 168, 212, 1)'
              ],
              borderWidth: 2,
              hoverBackgroundColor: [
                'rgba(98, 210, 162, 0.9)',
                'rgba(125, 211, 252, 0.9)',
                'rgba(249, 168, 212, 0.9)'
              ],
              hoverBorderWidth: 3
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'bottom',
                labels: {
                  color: '#f8fafc',
                  padding: 20,
                  font: {
                    size: 12,
                    weight: '500'
                  },
                  usePointStyle: true,
                  pointStyle: 'circle'
                }
              },
              tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                titleColor: '#f8fafc',
                bodyColor: '#f8fafc',
                borderColor: 'rgba(98, 210, 162, 0.5)',
                borderWidth: 1,
                cornerRadius: 8,
                displayColors: true,
                callbacks: {
                  label: function(context) {
                    var label = context.label || '';
                    var value = context.parsed || 0;
                    var unit = context.dataIndex === 0 ? 'L' : context.dataIndex === 1 ? 'km' : 'kWh';
                    return label + ': ' + value.toFixed(1) + ' ' + unit;
                  }
                }
              }
            },
            animation: {
              animateScale: true,
              animateRotate: true,
              duration: 1000,
              easing: 'easeOutQuart'
            }
          }
        });
      }
    };

    vm.init();
  }]);

  angular.module('carbonApp').controller('ResultsController', ['$window', '$timeout', 'ApiService', function ($window, $timeout, ApiService) {
    var vm = this;
    vm.user = null;
    vm.summary = { totalCO2: 0, month: '', year: '', topSourceLabel: 'N/A', suggestionTitle: 'No data yet', suggestionMessage: '', suggestionTips: [] };
    vm.animatedTotal = 0;
    vm.suggestionCards = [];
    vm.chartInstances = {};

    vm.init = function () {
      var sessionData = $window.sessionStorage.getItem('carbonUser');
      if (!sessionData) {
        $window.location.href = 'index.html';
        return;
      }
      vm.user = JSON.parse(sessionData);
      vm.loadResults();
    };

    vm.goBack = function () {
      $window.location.href = 'hub.html';
    };

    vm.logout = function () {
      $window.sessionStorage.removeItem('carbonUser');
      $window.location.href = 'index.html';
    };

    vm.loadResults = function () {
      ApiService.getYearlyData(vm.user.userId)
        .then(function (response) {
          var raw = response.data.records || [];
          if (!raw.length) {
            vm.summary.suggestionTitle = 'No data available yet';
            vm.summary.suggestionMessage = 'Submit your first monthly emission record from the dashboard to see results here.';
            return;
          }
          var latest = raw[raw.length - 1];
          vm.summary.totalCO2 = latest.totalCO2;
          vm.summary.month = latest.month;
          vm.summary.year = latest.year;
          var totals = {
            fuel: latest.fuel * 2.31,
            distance: latest.distance * 0.12,
            electricity: latest.electricity * 0.85
          };
          var highestKey = Object.keys(totals).reduce(function (best, current) {
            return totals[current] > totals[best] ? current : best;
          }, 'fuel');
          var advice = {
            fuel: {
              title: 'Fuel consumption is your highest emission source',
              message: 'Reduce fuel usage and use public transport or carpool where possible.',
              tips: ['Combine errands and reduce solo driving.', 'Keep your vehicle well-maintained.', 'Consider carpooling on regular routes.']
            },
            distance: {
              title: 'Travel distance is your highest emission source',
              message: 'Long-distance travel is the primary driver. Plan routes efficiently.',
              tips: ['Batch trips together to reduce overall distance.', 'Consider public transit for longer journeys.', 'Work remotely when travel can be avoided.']
            },
            electricity: {
              title: 'Electricity consumption is your highest emission source',
              message: 'Energy efficiency improvements will have the biggest impact.',
              tips: ['Switch to LED lighting and efficient appliances.', 'Unplug devices when not in use.', 'Optimize heating and cooling schedules.']
            }
          };
          vm.summary.topSourceLabel = advice[highestKey].title;
          vm.summary.suggestionTitle = advice[highestKey].title;
          vm.summary.suggestionMessage = advice[highestKey].message;
          vm.summary.suggestionTips = advice[highestKey].tips;
          vm.suggestionCards = [
            { label: 'Fuel', heading: 'Fuel Insight', message: 'Direct combustion emissions from fuel usage.', value: totals.fuel },
            { label: 'Travel', heading: 'Travel Insight', message: 'Emissions from distance traveled.', value: totals.distance },
            { label: 'Electricity', heading: 'Electricity Insight', message: 'Emissions from monthly power consumption.', value: totals.electricity }
          ];
          vm.renderResultsCharts(raw);
          vm.animateTotal();
        })
        .catch(function () {
          vm.summary.suggestionTitle = 'Unable to load results';
          vm.summary.suggestionMessage = 'Check your session and try again.';
        });
    };

    vm.renderResultsCharts = function (records) {
      var months = records.map(function (record) {
        return record.month + ' ' + record.year;
      });
      var emissions = records.map(function (record) {
        return record.totalCO2;
      });
      var yearlyTotals = {};
      records.forEach(function (record) {
        yearlyTotals[record.year] = (yearlyTotals[record.year] || 0) + record.totalCO2;
      });
      var yearLabels = Object.keys(yearlyTotals);
      var yearValues = yearLabels.map(function (year) {
        return yearlyTotals[year];
      });

      if (vm.chartInstances.resultsMonthly) {
        vm.chartInstances.resultsMonthly.destroy();
      }
      if (vm.chartInstances.resultsYearly) {
        vm.chartInstances.resultsYearly.destroy();
      }

      var ctxMonthly = document.getElementById('resultsMonthlyChart');
      if (ctxMonthly && typeof Chart !== 'undefined') {
        vm.chartInstances.resultsMonthly = new Chart(ctxMonthly, {
          type: 'line',
          data: {
            labels: months,
            datasets: [{ label: 'CO2 Emissions', data: emissions, borderColor: '#62d2a2', backgroundColor: 'rgba(98, 210, 162, 0.22)', fill: true, tension: 0.35, pointRadius: 4 }]
          },
          options: { responsive: true, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#d9e5db' } }, y: { ticks: { color: '#d9e5db' } } } }
        });
      }

      var ctxYearly = document.getElementById('resultsYearlyChart');
      if (ctxYearly && typeof Chart !== 'undefined') {
        vm.chartInstances.resultsYearly = new Chart(ctxYearly, {
          type: 'line',
          data: {
            labels: yearLabels,
            datasets: [{ label: 'Yearly total CO2', data: yearValues, borderColor: '#f8fafc', backgroundColor: 'rgba(248, 250, 252, 0.16)', fill: true, tension: 0.35, pointRadius: 4 }]
          },
          options: { responsive: true, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#d9e5db' } }, y: { ticks: { color: '#d9e5db' } } } }
        });
      }
    };

    vm.animateTotal = function () {
      var target = vm.summary.totalCO2;
      var current = 0;
      var steps = 60;
      var increment = target / steps;

      function step() {
        current += increment;
        vm.animatedTotal = current > target ? target : current;
        if (current < target) {
          $timeout(step, 16);
        }
      }
      step();
    };

    vm.init();
  }]);
})();
